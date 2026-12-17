import { createDeck, shuffleCards } from '../lib/deck';
import type { Difficulty, PokerCard } from '../types/poker';

export interface EatSmallFishState {
  difficulty: Difficulty;
  deck: PokerCard[];
  round: number;
  totalRounds: number;
  targetCard: PokerCard;
  pond: PokerCard[];
  selectedIds: string[];
  babyEatenPairs: number;
  aiEatenPairs: number;
  turn: 'baby' | 'ai';
  lastEatenText: string | null;
  status: 'playing' | 'finished';
}

export function getPondSize(difficulty: Difficulty): number {
  return difficulty === 'gentle' ? 8 : 12;
}

export function findPondPairs(pond: readonly PokerCard[], target: number): [string, string][] {
  const pairs: [string, string][] = [];
  for (let i = 0; i < pond.length; i++) {
    for (let j = i + 1; j < pond.length; j++) {
      if (pond[i].rank + pond[j].rank === target) {
        pairs.push([pond[i].id, pond[j].id]);
      }
    }
  }
  return pairs;
}

function buildFishDeck(difficulty: Difficulty, seedRound: number, rng: () => number): PokerCard[] {
  // Gentle: full 40-card deck (1-10 x 4 suits). Challenge: full 52-card deck (1-13 x 4 suits).
  const maxRank = difficulty === 'gentle' ? 10 : 13;
  return shuffleCards(createDeck({ minRank: 1, maxRank, seedPrefix: `ef${seedRound}_` }), rng);
}

function extractDisjointPairs(
  cards: readonly PokerCard[],
  targetRank: number,
  maxPairs: number,
): { pairCards: PokerCard[]; remaining: PokerCard[] } {
  const used = new Set<string>();
  const pairCards: PokerCard[] = [];

  for (let i = 0; i < cards.length && pairCards.length < maxPairs * 2; i++) {
    if (used.has(cards[i].id)) continue;
    for (let j = i + 1; j < cards.length; j++) {
      if (used.has(cards[j].id)) continue;
      if (cards[i].rank + cards[j].rank === targetRank) {
        used.add(cards[i].id);
        used.add(cards[j].id);
        pairCards.push(cards[i], cards[j]);
        break;
      }
    }
  }

  const remaining = cards.filter((c) => !used.has(c.id));
  return { pairCards, remaining };
}

export function generateFishRoundPond(
  difficulty: Difficulty,
  round: number,
  rng: () => number = Math.random,
  existingDeck?: readonly PokerCard[],
): { targetCard: PokerCard; pond: PokerCard[]; remainingDeck: PokerCard[] } {
  const pondSize = getPondSize(difficulty);
  const minTarget = difficulty === 'gentle' ? 5 : 7;
  const maxTarget = difficulty === 'gentle' ? 10 : 13;
  const minRequiredPairs = difficulty === 'gentle' ? 3 : 4;

  let workingDeck =
    existingDeck && existingDeck.length >= pondSize + 6
      ? [...existingDeck]
      : [
          ...(existingDeck ?? []),
          ...buildFishDeck(difficulty, round, rng),
        ];

  let chosenTargetIdx = -1;
  for (let idx = 0; idx < workingDeck.length; idx++) {
    const cand = workingDeck[idx];
    if (cand.rank < minTarget || cand.rank > maxTarget) continue;
    const poolWithoutTarget = workingDeck.filter((_, i) => i !== idx);
    const { pairCards } = extractDisjointPairs(poolWithoutTarget, cand.rank, minRequiredPairs);
    if (pairCards.length >= minRequiredPairs * 2) {
      chosenTargetIdx = idx;
      break;
    }
  }

  if (chosenTargetIdx === -1) {
    workingDeck = [...buildFishDeck(difficulty, round + 10, rng), ...workingDeck];
    chosenTargetIdx = workingDeck.findIndex(
      (c) => c.rank >= minTarget && c.rank <= maxTarget,
    );
    if (chosenTargetIdx === -1) chosenTargetIdx = 0;
  }

  const targetCard = workingDeck[chosenTargetIdx];
  const poolWithoutTarget = workingDeck.filter((_, i) => i !== chosenTargetIdx);
  const { pairCards, remaining } = extractDisjointPairs(
    poolWithoutTarget,
    targetCard.rank,
    minRequiredPairs,
  );

  const fillerNeeded = Math.max(0, pondSize - pairCards.length);
  // Prefer smaller-than-target fish for pond fillers so "small fish" look natural to kids
  const smallerFirst = [
    ...remaining.filter((c) => c.rank < targetCard.rank),
    ...remaining.filter((c) => c.rank >= targetCard.rank),
  ];
  const fillers = smallerFirst.slice(0, fillerNeeded);
  const fillerIdSet = new Set(fillers.map((c) => c.id));
  const remainingDeck = remaining.filter((c) => !fillerIdSet.has(c.id));

  return {
    targetCard,
    pond: shuffleCards([...pairCards, ...fillers], rng),
    remainingDeck,
  };
}

export function initEatSmallFishGame(
  difficulty: Difficulty,
  rng: () => number = Math.random,
): EatSmallFishState {
  const initialDeck = buildFishDeck(difficulty, 1, rng);
  const { targetCard, pond, remainingDeck } = generateFishRoundPond(
    difficulty,
    1,
    rng,
    initialDeck,
  );
  return {
    difficulty,
    deck: remainingDeck,
    round: 1,
    totalRounds: 5,
    targetCard,
    pond,
    selectedIds: [],
    babyEatenPairs: 0,
    aiEatenPairs: 0,
    turn: 'baby',
    lastEatenText: null,
    status: 'playing',
  };
}

function advancePondIfNeeded(
  state: EatSmallFishState,
  rng: () => number,
): EatSmallFishState {
  const remainingPairs = findPondPairs(state.pond, state.targetCard.rank);
  if (remainingPairs.length > 0) return state;

  if (state.round >= state.totalRounds) {
    return { ...state, status: 'finished' };
  }
  const nextRound = state.round + 1;
  // Recycle leftover un-eaten small fish back into the draw deck before dealing the next pond
  const combinedDeck = shuffleCards([...state.deck, ...state.pond], rng);
  const { targetCard, pond, remainingDeck } = generateFishRoundPond(
    state.difficulty,
    nextRound,
    rng,
    combinedDeck,
  );
  return {
    ...state,
    deck: remainingDeck,
    round: nextRound,
    targetCard,
    pond,
    selectedIds: [],
  };
}

export function selectPondFish(
  state: EatSmallFishState,
  cardId: string,
  rng: () => number = Math.random,
): { nextState: EatSmallFishState; ate: boolean; invalidPair: boolean } {
  if (state.status !== 'playing' || state.turn !== 'baby') {
    return { nextState: state, ate: false, invalidPair: false };
  }

  if (state.selectedIds.includes(cardId)) {
    return {
      nextState: {
        ...state,
        selectedIds: state.selectedIds.filter((id) => id !== cardId),
      },
      ate: false,
      invalidPair: false,
    };
  }

  const nextSelected = [...state.selectedIds, cardId];
  if (nextSelected.length < 2) {
    return {
      nextState: { ...state, selectedIds: nextSelected },
      ate: false,
      invalidPair: false,
    };
  }

  const first = state.pond.find((c) => c.id === nextSelected[0]);
  const second = state.pond.find((c) => c.id === nextSelected[1]);
  if (!first || !second) {
    return { nextState: { ...state, selectedIds: [] }, ate: false, invalidPair: false };
  }

  if (first.rank + second.rank === state.targetCard.rank) {
    const nextPond = state.pond.filter((c) => c.id !== first.id && c.id !== second.id);
    const updated: EatSmallFishState = {
      ...state,
      pond: nextPond,
      selectedIds: [],
      babyEatenPairs: state.babyEatenPairs + 1,
      turn: 'ai',
      lastEatenText: `${first.rank} + ${second.rank} = ${state.targetCard.rank}`,
    };
    return {
      ate: true,
      invalidPair: false,
      nextState: advancePondIfNeeded(updated, rng),
    };
  }

  return {
    ate: false,
    invalidPair: true,
    nextState: { ...state, selectedIds: [] },
  };
}

export function stepAiEatFish(
  state: EatSmallFishState,
  rng: () => number = Math.random,
): EatSmallFishState {
  if (state.status !== 'playing' || state.turn !== 'ai') return state;

  const pairs = findPondPairs(state.pond, state.targetCard.rank);
  const canEat = pairs.length > 0 && (state.difficulty === 'challenge' || rng() < 0.72);

  if (!canEat) {
    return {
      ...state,
      turn: 'baby',
      lastEatenText: null,
    };
  }

  const [idA, idB] = pairs[0];
  const cardA = state.pond.find((c) => c.id === idA)!;
  const cardB = state.pond.find((c) => c.id === idB)!;
  const nextPond = state.pond.filter((c) => c.id !== idA && c.id !== idB);

  const updated: EatSmallFishState = {
    ...state,
    pond: nextPond,
    aiEatenPairs: state.aiEatenPairs + 1,
    turn: 'baby',
    lastEatenText: `${cardA.rank} + ${cardB.rank} = ${state.targetCard.rank}`,
  };
  return advancePondIfNeeded(updated, rng);
}
