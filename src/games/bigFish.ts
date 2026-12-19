import { createDeck, shuffleCards } from '../lib/deck';
import type { Difficulty, PokerCard } from '../types/poker';

export interface BigFishState {
  difficulty: Difficulty;
  babyDeck: PokerCard[];
  aiDeck: PokerCard[];
  babyCard: PokerCard | null;
  aiCard: PokerCard | null;
  pot: PokerCard[];
  babyWon: PokerCard[];
  aiWon: PokerCard[];
  roundWinner: 'baby' | 'ai' | 'tie' | null;
  isTieBreaker: boolean;
  status: 'ready' | 'ai-revealed' | 'comparing' | 'revealed' | 'finished';
}

export function initBigFishGame(
  difficulty: Difficulty,
  rng: () => number = Math.random,
): BigFishState {
  // Gentle: 40 cards (1-10 x 4 suits, 20 each). Challenge: full 52 cards (1-K x 4 suits, 26 each).
  const maxRank = difficulty === 'gentle' ? 10 : 13;
  const trimmed = shuffleCards(createDeck({ minRank: 1, maxRank, seedPrefix: 'bf' }), rng);
  const half = trimmed.length / 2;

  return {
    difficulty,
    babyDeck: trimmed.slice(0, half),
    aiDeck: trimmed.slice(half),
    babyCard: null,
    aiCard: null,
    pot: [],
    babyWon: [],
    aiWon: [],
    roundWinner: null,
    isTieBreaker: false,
    status: 'ready',
  };
}

export function revealBigFishAiCard(state: BigFishState): BigFishState {
  if (state.status !== 'ready' && state.status !== 'revealed') return state;
  if (state.babyDeck.length === 0 || state.aiDeck.length === 0) {
    return { ...state, status: 'finished' };
  }

  const [aiCard, ...aiDeck] = state.aiDeck;
  return { ...state, aiCard, aiDeck, roundWinner: null, status: 'ai-revealed' };
}

export function revealBigFishBabyCard(state: BigFishState): BigFishState {
  if (state.status !== 'ai-revealed' || !state.aiCard || !state.babyDeck.length) return state;
  const { aiCard } = state;
  const [babyCard, ...restBaby] = state.babyDeck;
  const nextPot = [...state.pot, babyCard, aiCard];

  let roundWinner: 'baby' | 'ai' | 'tie';
  if (babyCard.rank > aiCard.rank) {
    roundWinner = 'baby';
  } else if (aiCard.rank > babyCard.rank) {
    roundWinner = 'ai';
  } else {
    roundWinner = 'tie';
  }

  return {
    ...state,
    babyDeck: restBaby,
    babyCard,
    pot: nextPot,
    roundWinner,
    isTieBreaker: false,
    status: 'comparing',
  };
}

export function revealBigFishCards(state: BigFishState): BigFishState {
  return revealBigFishBabyCard(revealBigFishAiCard(state));
}

/**
 * Collects the compared arena cards into the winner's basket (or leaves them in the tie pot).
 */
export function collectBigFishRound(state: BigFishState): BigFishState {
  if (state.status !== 'comparing') return state;

  const { roundWinner, pot } = state;
  const nextBabyWon = roundWinner === 'baby' ? [...state.babyWon, ...pot] : state.babyWon;
  const nextAiWon = roundWinner === 'ai' ? [...state.aiWon, ...pot] : state.aiWon;

  const isOut = state.babyDeck.length === 0 || state.aiDeck.length === 0;
  let finalBabyWon = nextBabyWon;
  let finalAiWon = nextAiWon;
  let finalPot = roundWinner === 'tie' ? pot : [];

  if (isOut && roundWinner === 'tie') {
    const halfPot = Math.ceil(pot.length / 2);
    finalBabyWon = [...nextBabyWon, ...pot.slice(0, halfPot)];
    finalAiWon = [...nextAiWon, ...pot.slice(halfPot)];
    finalPot = [];
  }

  return {
    ...state,
    babyCard: null,
    aiCard: null,
    pot: finalPot,
    babyWon: finalBabyWon,
    aiWon: finalAiWon,
    isTieBreaker: !isOut && roundWinner === 'tie',
    status: isOut ? 'finished' : 'revealed',
  };
}

/**
 * Single-step convenience helper (flips and immediately collects).
 */
export function flipBigFishRound(state: BigFishState): BigFishState {
  if (state.status === 'comparing') return state;
  return collectBigFishRound(revealBigFishCards(state));
}
