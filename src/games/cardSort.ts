import { createDeck, getSuitColor, shuffleCards } from '../lib/deck';
import type { Difficulty, PokerCard, Suit } from '../types/poker';

export type SortMode = 'two-color' | 'four-suit';
export type SortBasket = 'red' | 'black' | 'heart' | 'diamond' | 'spade' | 'club';

export interface CardSortState {
  difficulty: Difficulty;
  sortMode: SortMode;
  babyQueue: PokerCard[];
  aiQueue: PokerCard[];
  lastBabyCard: PokerCard | null;
  lastAiCard: PokerCard | null;
  babySortedCount: number;
  aiSortedCount: number;
  totalPerPlayer: number;
  winner: 'baby' | 'ai' | null;
  status: 'playing' | 'finished';
}

export function initCardSortGame(
  difficulty: Difficulty,
  sortMode?: SortMode,
  rng: () => number = Math.random,
): CardSortState {
  const mode: SortMode = sortMode ?? (difficulty === 'gentle' ? 'two-color' : 'four-suit');
  // Gentle: one 40-card deck split in two stacks of 20 each.
  // Challenge: every player sorts their own full 40-card stack (80 cards on the table in total).
  const count = difficulty === 'gentle' ? 20 : 40;

  let babyQueue: PokerCard[];
  let aiQueue: PokerCard[];
  if (difficulty === 'gentle') {
    const baseDeck = shuffleCards(createDeck({ minRank: 1, maxRank: 10, seedPrefix: 'cs' }), rng);
    babyQueue = baseDeck.slice(0, count);
    aiQueue = baseDeck.slice(count, count * 2);
  } else {
    babyQueue = shuffleCards(createDeck({ minRank: 1, maxRank: 10, seedPrefix: 'csb' }), rng);
    aiQueue = shuffleCards(createDeck({ minRank: 1, maxRank: 10, seedPrefix: 'csa' }), rng);
  }

  return {
    difficulty,
    sortMode: mode,
    babyQueue,
    aiQueue,
    lastBabyCard: null,
    lastAiCard: null,
    babySortedCount: 0,
    aiSortedCount: 0,
    totalPerPlayer: count,
    winner: null,
    status: 'playing',
  };
}

export function doesCardMatchBasket(
  card: PokerCard,
  basket: SortBasket,
  mode: SortMode,
): boolean {
  if (mode === 'two-color') {
    const color = getSuitColor(card.suit);
    return (basket === 'red' && color === 'red') || (basket === 'black' && color === 'black');
  }
  return card.suit === (basket as Suit);
}

export function sortBabyCard(
  state: CardSortState,
  basket: SortBasket,
): { nextState: CardSortState; correct: boolean } {
  if (state.status !== 'playing' || state.babyQueue.length === 0) {
    return { nextState: state, correct: false };
  }

  const [topCard, ...rest] = state.babyQueue;
  if (!doesCardMatchBasket(topCard, basket, state.sortMode)) {
    return { nextState: state, correct: false };
  }

  const nextCount = state.babySortedCount + 1;
  const finished = rest.length === 0;

  return {
    correct: true,
    nextState: {
      ...state,
      lastBabyCard: topCard,
      babyQueue: rest,
      babySortedCount: nextCount,
      winner: finished ? 'baby' : state.winner,
      status: finished ? 'finished' : 'playing',
    },
  };
}

export function stepAiCardSort(state: CardSortState): CardSortState {
  if (state.status !== 'playing' || state.aiQueue.length === 0) return state;
  const [topCard, ...rest] = state.aiQueue;
  const nextCount = state.aiSortedCount + 1;
  const finished = rest.length === 0;
  return {
    ...state,
    lastAiCard: topCard,
    aiQueue: rest,
    aiSortedCount: nextCount,
    winner: finished ? 'ai' : state.winner,
    status: finished ? 'finished' : 'playing',
  };
}
