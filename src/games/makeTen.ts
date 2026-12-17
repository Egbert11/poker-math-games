import { createDeck, shuffleCards } from '../lib/deck';
import type { Difficulty, PokerCard } from '../types/poker';

export type MakeTenTarget = 5 | 10;

export interface MakeTenState {
  difficulty: Difficulty;
  targetSum: MakeTenTarget;
  deck: PokerCard[];
  tableCards: PokerCard[];
  selectedIds: string[];
  babyCollected: PokerCard[];
  aiCollected: PokerCard[];
  turn: 'baby' | 'ai';
  hasFlippedThisTurn: boolean;
  lastPairMsg: string | null;
  status: 'playing' | 'finished';
}

export function initMakeTenGame(
  difficulty: Difficulty,
  targetSum: MakeTenTarget = 10,
  rng: () => number = Math.random,
): MakeTenState {
  const maxRank = targetSum === 5 ? 4 : 9;
  const deck = shuffleCards(
    createDeck({
      minRank: 1,
      maxRank,
      suits: difficulty === 'gentle' ? ['heart', 'spade'] : ['heart', 'spade', 'diamond', 'club'],
      seedPrefix: 'mt',
    }),
    rng,
  );
  // Start with 4 cards already visible on the table
  const initialTable = deck.slice(0, 4);
  const remainingDeck = deck.slice(4);

  return {
    difficulty,
    targetSum,
    deck: remainingDeck,
    tableCards: initialTable,
    selectedIds: [],
    babyCollected: [],
    aiCollected: [],
    turn: 'baby',
    hasFlippedThisTurn: false,
    lastPairMsg: null,
    status: 'playing',
  };
}

export function findValidMakeTenPairs(
  tableCards: readonly PokerCard[],
  targetSum: MakeTenTarget,
): [string, string][] {
  const pairs: [string, string][] = [];
  for (let i = 0; i < tableCards.length; i++) {
    for (let j = i + 1; j < tableCards.length; j++) {
      if (tableCards[i].rank + tableCards[j].rank === targetSum) {
        pairs.push([tableCards[i].id, tableCards[j].id]);
      }
    }
  }
  return pairs;
}

export function flipMakeTenCard(state: MakeTenState): MakeTenState {
  if (state.status !== 'playing' || state.hasFlippedThisTurn) return state;
  if (state.deck.length === 0) {
    const anyPairs = findValidMakeTenPairs(state.tableCards, state.targetSum).length > 0;
    return {
      ...state,
      hasFlippedThisTurn: true,
      status: anyPairs ? 'playing' : 'finished',
    };
  }

  const [flipped, ...restDeck] = state.deck;
  return {
    ...state,
    deck: restDeck,
    tableCards: [...state.tableCards, flipped],
    hasFlippedThisTurn: true,
    selectedIds: [],
    lastPairMsg: null,
  };
}

export function selectMakeTenCard(
  state: MakeTenState,
  cardId: string,
): { nextState: MakeTenState; matched: boolean; invalidPair: boolean } {
  if (state.status !== 'playing' || state.turn !== 'baby') {
    return { nextState: state, matched: false, invalidPair: false };
  }

  if (state.selectedIds.includes(cardId)) {
    return {
      nextState: {
        ...state,
        selectedIds: state.selectedIds.filter((id) => id !== cardId),
      },
      matched: false,
      invalidPair: false,
    };
  }

  const nextSelected = [...state.selectedIds, cardId];
  if (nextSelected.length < 2) {
    return {
      nextState: { ...state, selectedIds: nextSelected },
      matched: false,
      invalidPair: false,
    };
  }

  const first = state.tableCards.find((c) => c.id === nextSelected[0]);
  const second = state.tableCards.find((c) => c.id === nextSelected[1]);
  if (!first || !second) {
    return { nextState: { ...state, selectedIds: [] }, matched: false, invalidPair: false };
  }

  if (first.rank + second.rank === state.targetSum) {
    const nextTable = state.tableCards.filter((c) => c.id !== first.id && c.id !== second.id);
    const nextBaby = [...state.babyCollected, first, second];
    const noMoreMoves =
      state.deck.length === 0 && findValidMakeTenPairs(nextTable, state.targetSum).length === 0;

    return {
      matched: true,
      invalidPair: false,
      nextState: {
        ...state,
        tableCards: nextTable,
        selectedIds: [],
        babyCollected: nextBaby,
        lastPairMsg: `${first.rank} + ${second.rank} = ${state.targetSum}`,
        status: noMoreMoves ? 'finished' : 'playing',
      },
    };
  }

  return {
    matched: false,
    invalidPair: true,
    nextState: { ...state, selectedIds: [] },
  };
}

export function endBabyMakeTenTurn(state: MakeTenState): MakeTenState {
  if (state.status !== 'playing' || state.turn !== 'baby') return state;
  const noMoreMoves =
    state.deck.length === 0 && findValidMakeTenPairs(state.tableCards, state.targetSum).length === 0;
  if (noMoreMoves) {
    return { ...state, status: 'finished' };
  }
  return {
    ...state,
    turn: 'ai',
    hasFlippedThisTurn: false,
    selectedIds: [],
  };
}

export function stepAiMakeTenTurn(
  state: MakeTenState,
  rng: () => number = Math.random,
): MakeTenState {
  if (state.status !== 'playing' || state.turn !== 'ai') return state;

  const afterFlip = state.hasFlippedThisTurn ? state : flipMakeTenCard(state);
  const pairs = findValidMakeTenPairs(afterFlip.tableCards, afterFlip.targetSum);

  // In gentle mode, partner sometimes misses spotting a pair to leave fun pairs for baby
  const spotChance = afterFlip.difficulty === 'gentle' ? 0.55 : 0.9;
  let nextTable = afterFlip.tableCards;
  let nextAiCollected = afterFlip.aiCollected;
  let pairMsg: string | null = null;

  if (pairs.length > 0 && rng() < spotChance) {
    const [idA, idB] = pairs[0];
    const cardA = nextTable.find((c) => c.id === idA)!;
    const cardB = nextTable.find((c) => c.id === idB)!;
    nextTable = nextTable.filter((c) => c.id !== idA && c.id !== idB);
    nextAiCollected = [...nextAiCollected, cardA, cardB];
    pairMsg = `${cardA.rank} + ${cardB.rank} = ${afterFlip.targetSum}`;
  }

  const noMoreMoves =
    afterFlip.deck.length === 0 &&
    findValidMakeTenPairs(nextTable, afterFlip.targetSum).length === 0;

  return {
    ...afterFlip,
    tableCards: nextTable,
    aiCollected: nextAiCollected,
    turn: 'baby',
    hasFlippedThisTurn: false,
    selectedIds: [],
    lastPairMsg: pairMsg,
    status: noMoreMoves ? 'finished' : 'playing',
  };
}
