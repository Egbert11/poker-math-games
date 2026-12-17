import { createDeck, shuffleCards } from '../lib/deck';
import type { Difficulty, PokerCard } from '../types/poker';

export interface Blackjack21State {
  difficulty: Difficulty;
  round: number;
  totalRounds: number;
  deck: PokerCard[];
  babyCards: PokerCard[];
  aiCards: PokerCard[];
  babyTotal: number;
  aiTotal: number;
  babyStand: boolean;
  aiStand: boolean;
  babyBusted: boolean;
  aiBusted: boolean;
  turn: 'baby' | 'ai';
  babyRoundsWon: number;
  aiRoundsWon: number;
  roundWinner: 'baby' | 'ai' | 'tie' | null;
  status: 'playing' | 'round-result' | 'finished';
}

export function cardPoint21(card: PokerCard): number {
  return card.rank >= 10 ? 10 : card.rank;
}

export function sumPoints21(cards: readonly PokerCard[]): number {
  return cards.reduce((acc, c) => acc + cardPoint21(c), 0);
}

export function initBlackjackRound(
  difficulty: Difficulty,
  round: number,
  totalRounds: number,
  babyRoundsWon: number,
  aiRoundsWon: number,
  rng: () => number = Math.random,
): Blackjack21State {
  const maxRank = difficulty === 'gentle' ? 9 : 13;
  const deck = shuffleCards(
    createDeck({ minRank: 1, maxRank, seedPrefix: `bj${round}` }),
    rng,
  );
  const babyCards = [deck[0]];
  const aiCards = [deck[1]];

  return {
    difficulty,
    round,
    totalRounds,
    deck: deck.slice(2),
    babyCards,
    aiCards,
    babyTotal: sumPoints21(babyCards),
    aiTotal: sumPoints21(aiCards),
    babyStand: false,
    aiStand: false,
    babyBusted: false,
    aiBusted: false,
    turn: 'baby',
    babyRoundsWon,
    aiRoundsWon,
    roundWinner: null,
    status: 'playing',
  };
}

export function initBlackjack21Game(
  difficulty: Difficulty,
  rng: () => number = Math.random,
): Blackjack21State {
  return initBlackjackRound(difficulty, 1, 3, 0, 0, rng);
}

function resolveBlackjackRound(state: Blackjack21State): Blackjack21State {
  let winner: 'baby' | 'ai' | 'tie';
  if (state.babyBusted && state.aiBusted) {
    winner = 'tie';
  } else if (state.babyBusted) {
    winner = 'ai';
  } else if (state.aiBusted) {
    winner = 'baby';
  } else if (state.babyTotal > state.aiTotal) {
    winner = 'baby';
  } else if (state.aiTotal > state.babyTotal) {
    winner = 'ai';
  } else {
    winner = 'tie';
  }

  return {
    ...state,
    babyRoundsWon: winner === 'baby' ? state.babyRoundsWon + 1 : state.babyRoundsWon,
    aiRoundsWon: winner === 'ai' ? state.aiRoundsWon + 1 : state.aiRoundsWon,
    roundWinner: winner,
    status: 'round-result',
  };
}

export function hitBlackjack21(
  state: Blackjack21State,
  who: 'baby' | 'ai',
): Blackjack21State {
  if (state.status !== 'playing' || state.turn !== who || state.deck.length === 0) {
    return state;
  }

  const [card, ...restDeck] = state.deck;
  const nextBabyCards = who === 'baby' ? [...state.babyCards, card] : state.babyCards;
  const nextAiCards = who === 'ai' ? [...state.aiCards, card] : state.aiCards;
  const babyTotal = sumPoints21(nextBabyCards);
  const aiTotal = sumPoints21(nextAiCards);
  const babyBusted = babyTotal > 21;
  const aiBusted = aiTotal > 21;

  const updated: Blackjack21State = {
    ...state,
    deck: restDeck,
    babyCards: nextBabyCards,
    aiCards: nextAiCards,
    babyTotal,
    aiTotal,
    babyBusted,
    aiBusted,
    babyStand: who === 'baby' && babyBusted ? true : state.babyStand,
    aiStand: who === 'ai' && aiBusted ? true : state.aiStand,
  };

  if (babyBusted || aiBusted || (updated.babyStand && updated.aiStand)) {
    return resolveBlackjackRound(updated);
  }

  const otherStand = who === 'baby' ? updated.aiStand : updated.babyStand;
  return {
    ...updated,
    turn: otherStand ? who : who === 'baby' ? 'ai' : 'baby',
  };
}

export function standBlackjack21(
  state: Blackjack21State,
  who: 'baby' | 'ai',
): Blackjack21State {
  if (state.status !== 'playing' || state.turn !== who) return state;

  const updated: Blackjack21State = {
    ...state,
    babyStand: who === 'baby' ? true : state.babyStand,
    aiStand: who === 'ai' ? true : state.aiStand,
  };

  if (updated.babyStand && updated.aiStand) {
    return resolveBlackjackRound(updated);
  }

  return {
    ...updated,
    turn: who === 'baby' ? 'ai' : 'baby',
  };
}

export function stepAiBlackjack21(state: Blackjack21State): Blackjack21State {
  if (state.status !== 'playing' || state.turn !== 'ai') return state;
  const threshold = state.difficulty === 'gentle' ? 16 : 17;
  // If baby already stood with a higher score <= 21, AI tries to catch up
  const mustBeat = state.babyStand && !state.babyBusted && state.aiTotal < state.babyTotal;
  if (state.aiTotal < threshold || (mustBeat && state.aiTotal <= 18)) {
    return hitBlackjack21(state, 'ai');
  }
  return standBlackjack21(state, 'ai');
}
