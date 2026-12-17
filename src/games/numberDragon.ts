import { createCard, FOUR_SUITS, shuffleCards } from '../lib/deck';
import type { CardRank, Difficulty, PokerCard, Suit } from '../types/poker';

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

function buildPlayerDragonPool(
  ranks: readonly CardRank[],
  extraCount: number,
  primarySuits: readonly Suit[],
  prefix: string,
  rng: () => number,
): PokerCard[] {
  const baseCards = ranks.map((r, idx) =>
    createCard(primarySuits[idx % primarySuits.length], r, `${prefix}${r}`),
  );
  const extraRanks = shuffleCards(ranks, rng).slice(0, extraCount);
  const extraCards = extraRanks.map((r, idx) =>
    createCard(FOUR_SUITS[(idx + 2) % FOUR_SUITS.length], r, `${prefix}x${idx}_${r}`),
  );
  return shuffleCards([...baseCards, ...extraCards], rng);
}

export function initNumberDragonGame(
  difficulty: Difficulty,
  direction: DragonDirection = 'asc',
  rng: () => number = Math.random,
): NumberDragonState {
  // Gentle: 1..10 dragon with 16 spread cards (dual-suit + extra cards).
  // Challenge: full 1..13 (A..K) straight with 20 spread cards.
  const maxRank = difficulty === 'gentle' ? 10 : 13;
  const extraCount = difficulty === 'gentle' ? 6 : 7;
  const ranks: CardRank[] = Array.from({ length: maxRank }, (_, i) => (i + 1) as CardRank);
  const targetSequence = direction === 'asc' ? ranks : [...ranks].reverse();

  const babyPool = buildPlayerDragonPool(
    ranks,
    extraCount,
    difficulty === 'gentle' ? ['heart', 'diamond'] : FOUR_SUITS,
    'b',
    rng,
  );
  const aiPool = buildPlayerDragonPool(
    ranks,
    extraCount,
    difficulty === 'gentle' ? ['spade', 'club'] : FOUR_SUITS,
    'a',
    rng,
  );

  return {
    difficulty,
    direction,
    targetSequence,
    babyPool,
    aiPool,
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
