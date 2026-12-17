import { createDeck, getSuitColor, shuffleCards } from '../lib/deck';
import type { Difficulty, PokerCard, Suit } from '../types/poker';

export type SortMode = 'two-color' | 'four-suit';
export type SortBasket = 'red' | 'black' | 'heart' | 'diamond' | 'spade' | 'club';

export interface CardSortState {
  difficulty: Difficulty;
  sortMode: SortMode;
  babyQueue: PokerCard[];
  aiQueue: PokerCard[];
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
  const count = difficulty === 'gentle' ? 8 : 12;

  const baseDeck = shuffleCards(
    createDeck({ minRank: 1, maxRank: 10, seedPrefix: 'cs' }),
    rng,
  );
  const babyQueue = baseDeck.slice(0, count);
  const aiQueue = baseDeck.slice(count, count * 2);

  return {
    difficulty,
    sortMode: mode,
    babyQueue,
    aiQueue,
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
      babyQueue: rest,
      babySortedCount: nextCount,
      winner: finished ? 'baby' : state.winner,
      status: finished ? 'finished' : 'playing',
    },
  };
}

export function stepAiCardSort(state: CardSortState): CardSortState {
  if (state.status !== 'playing' || state.aiQueue.length === 0) return state;
  const [, ...rest] = state.aiQueue;
  const nextCount = state.aiSortedCount + 1;
  const finished = rest.length === 0;
  return {
    ...state,
    aiQueue: rest,
    aiSortedCount: nextCount,
    winner: finished ? 'ai' : state.winner,
    status: finished ? 'finished' : 'playing',
  };
}
