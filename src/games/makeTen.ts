import { createCard, createDeck, FOUR_SUITS, shuffleCards } from '../lib/deck';
import type { CardRank, Difficulty, PokerCard } from '../types/poker';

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

export function getMakeTenTableSize(difficulty: Difficulty): number {
  return difficulty === 'gentle' ? 8 : 10;
}

function buildMakeTenDeck(
  difficulty: Difficulty,
  targetSum: MakeTenTarget,
  rng: () => number,
): PokerCard[] {
  if (targetSum === 5) {
    // Gentle: 40 pairable cards (1..4 across suits). Challenge: 52 pairable cards.
    const copies = difficulty === 'gentle' ? 2 : 3;
    const base = createDeck({
      minRank: 1,
      maxRank: 4,
      suits: FOUR_SUITS,
      copiesPerCombo: copies,
      seedPrefix: 'mt5',
    });
    const extras: PokerCard[] =
      difficulty === 'gentle'
        ? [
            createCard('heart', 1, 'mt5e1'),
            createCard('heart', 4, 'mt5e2'),
            createCard('spade', 2, 'mt5e3'),
            createCard('spade', 3, 'mt5e4'),
            createCard('diamond', 1, 'mt5e5'),
            createCard('diamond', 4, 'mt5e6'),
            createCard('club', 2, 'mt5e7'),
            createCard('club', 3, 'mt5e8'),
          ]
        : [
            createCard('heart', 1, 'mt5e1'),
            createCard('spade', 4, 'mt5e2'),
            createCard('diamond', 2, 'mt5e3'),
            createCard('club', 3, 'mt5e4'),
          ];
    return shuffleCards([...base, ...extras], rng);
  }

  // targetSum === 10
  // Base 36 cards (1..9 x 4 suits) + 4 extra 5s = 40 cleanly pairable cards for Gentle.
  const base36 = createDeck({
    minRank: 1,
    maxRank: 9,
    suits: FOUR_SUITS,
    seedPrefix: 'mt10',
  });
  const extraFives = FOUR_SUITS.map((suit, idx) =>
    createCard(suit, 5, `mt10f${idx}`),
  );

  if (difficulty === 'gentle') {
    return shuffleCards([...base36, ...extraFives], rng);
  }

  // Challenge: 52 cleanly pairable cards (40 + 6 complementary pairs = 52)
  const extraPairsRanks: [CardRank, CardRank][] = [
    [1, 9],
    [2, 8],
    [3, 7],
    [4, 6],
    [2, 8],
    [3, 7],
  ];
  const extraChallengeCards: PokerCard[] = [];
  extraPairsRanks.forEach(([rA, rB], idx) => {
    const suitA = FOUR_SUITS[idx % FOUR_SUITS.length];
    const suitB = FOUR_SUITS[(idx + 2) % FOUR_SUITS.length];
    extraChallengeCards.push(createCard(suitA, rA, `mt10c${idx}a`));
    extraChallengeCards.push(createCard(suitB, rB, `mt10c${idx}b`));
  });

  return shuffleCards([...base36, ...extraFives, ...extraChallengeCards], rng);
}

export function initMakeTenGame(
  difficulty: Difficulty,
  targetSum: MakeTenTarget = 10,
  rng: () => number = Math.random,
): MakeTenState {
  const deck = buildMakeTenDeck(difficulty, targetSum, rng);
  const initialCount = getMakeTenTableSize(difficulty);
  const initialTable = deck.slice(0, initialCount);
  const remainingDeck = deck.slice(initialCount);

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

  // Flip at least 1 card, and replenish table up to target visible spread (8 or 10)
  const desiredSize = getMakeTenTableSize(state.difficulty);
  const drawCount = Math.min(
    state.deck.length,
    Math.max(1, desiredSize - state.tableCards.length),
  );
  const flippedCards = state.deck.slice(0, drawCount);
  const restDeck = state.deck.slice(drawCount);

  return {
    ...state,
    deck: restDeck,
    tableCards: [...state.tableCards, ...flippedCards],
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
