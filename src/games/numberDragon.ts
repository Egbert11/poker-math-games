import { createCard, shuffleCards } from '../lib/deck';
import type { CardRank, Difficulty, PokerCard } from '../types/poker';

export type DragonDirection = 'asc' | 'desc';

export interface NumberDragonState {
  difficulty: Difficulty;
  direction: DragonDirection;
  targetSequence: CardRank[];
  babyPool: PokerCard[];
  aiPool: PokerCard[];
  babyPlaced: PokerCard[];
  aiPlaced: PokerCard[];
  winner: 'baby' | 'ai' | null;
  status: 'playing' | 'finished';
}

export function initNumberDragonGame(
  difficulty: Difficulty,
  direction: DragonDirection = 'asc',
  rng: () => number = Math.random,
): NumberDragonState {
  const ranks: CardRank[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const targetSequence = direction === 'asc' ? ranks : [...ranks].reverse();

  const babyCards = ranks.map((r) => createCard('heart', r, `b${r}`));
  const aiCards = ranks.map((r) => createCard('spade', r, `a${r}`));

  return {
    difficulty,
    direction,
    targetSequence,
    babyPool: shuffleCards(babyCards, rng),
    aiPool: shuffleCards(aiCards, rng),
    babyPlaced: [],
    aiPlaced: [],
    winner: null,
    status: 'playing',
  };
}

export function getNextNeededRank(state: NumberDragonState, who: 'baby' | 'ai'): CardRank | null {
  const placed = who === 'baby' ? state.babyPlaced : state.aiPlaced;
  if (placed.length >= state.targetSequence.length) return null;
  return state.targetSequence[placed.length];
}

export function placeDragonCard(
  state: NumberDragonState,
  who: 'baby' | 'ai',
  cardId: string,
): { nextState: NumberDragonState; correct: boolean } {
  if (state.status !== 'playing') {
    return { nextState: state, correct: false };
  }

  const neededRank = getNextNeededRank(state, who);
  if (neededRank === null) {
    return { nextState: state, correct: false };
  }

  const pool = who === 'baby' ? state.babyPool : state.aiPool;
  const card = pool.find((c) => c.id === cardId);
  if (!card || card.rank !== neededRank) {
    return { nextState: state, correct: false };
  }

  const nextPool = pool.filter((c) => c.id !== cardId);
  const nextPlaced = [...(who === 'baby' ? state.babyPlaced : state.aiPlaced), card];
  const completed = nextPlaced.length === state.targetSequence.length;

  return {
    correct: true,
    nextState: {
      ...state,
      babyPool: who === 'baby' ? nextPool : state.babyPool,
      aiPool: who === 'ai' ? nextPool : state.aiPool,
      babyPlaced: who === 'baby' ? nextPlaced : state.babyPlaced,
      aiPlaced: who === 'ai' ? nextPlaced : state.aiPlaced,
      winner: completed ? who : state.winner,
      status: completed ? 'finished' : 'playing',
    },
  };
}

export function stepAiDragon(state: NumberDragonState): NumberDragonState {
  if (state.status !== 'playing') return state;
  const needed = getNextNeededRank(state, 'ai');
  if (needed === null) return state;
  const card = state.aiPool.find((c) => c.rank === needed);
  if (!card) return state;
  return placeDragonCard(state, 'ai', card.id).nextState;
}
