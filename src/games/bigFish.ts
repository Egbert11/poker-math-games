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
  status: 'ready' | 'revealed' | 'finished';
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

export function flipBigFishRound(state: BigFishState): BigFishState {
  if (state.status === 'finished') return state;
  if (state.babyDeck.length === 0 || state.aiDeck.length === 0) {
    return { ...state, status: 'finished' };
  }

  const [babyCard, ...restBaby] = state.babyDeck;
  const [aiCard, ...restAi] = state.aiDeck;
  const nextPot = [...state.pot, babyCard, aiCard];

  let roundWinner: 'baby' | 'ai' | 'tie';
  if (babyCard.rank > aiCard.rank) {
    roundWinner = 'baby';
  } else if (aiCard.rank > babyCard.rank) {
    roundWinner = 'ai';
  } else {
    roundWinner = 'tie';
  }

  const nextBabyWon = roundWinner === 'baby' ? [...state.babyWon, ...nextPot] : state.babyWon;
  const nextAiWon = roundWinner === 'ai' ? [...state.aiWon, ...nextPot] : state.aiWon;

  const isOut = restBaby.length === 0 || restAi.length === 0;
  // If tie happens on the very last card, split pot fairly (1 each)
  let finalBabyWon = nextBabyWon;
  let finalAiWon = nextAiWon;
  let finalPot = roundWinner === 'tie' ? nextPot : [];

  if (isOut && roundWinner === 'tie') {
    const halfPot = Math.ceil(nextPot.length / 2);
    finalBabyWon = [...nextBabyWon, ...nextPot.slice(0, halfPot)];
    finalAiWon = [...nextAiWon, ...nextPot.slice(halfPot)];
    finalPot = [];
  }

  return {
    ...state,
    babyDeck: restBaby,
    aiDeck: restAi,
    babyCard,
    aiCard,
    pot: finalPot,
    babyWon: finalBabyWon,
    aiWon: finalAiWon,
    roundWinner,
    isTieBreaker: !isOut && roundWinner === 'tie',
    status: isOut ? 'finished' : 'revealed',
  };
}
