import { createCard, pickRandom, shuffleCards } from '../lib/deck';
import type { CardRank, Difficulty, PokerCard } from '../types/poker';

export interface EatSmallFishState {
  difficulty: Difficulty;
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

export function generateFishRoundPond(
  difficulty: Difficulty,
  round: number,
  rng: () => number = Math.random,
): { targetCard: PokerCard; pond: PokerCard[] } {
  const targetRank = (
    difficulty === 'gentle'
      ? Math.floor(rng() * 4) + 4 // 4..7
      : Math.floor(rng() * 5) + 6 // 6..10
  ) as CardRank;

  const suits = ['heart', 'diamond', 'spade', 'club'] as const;
  const targetCard = createCard(pickRandom([...suits], rng), targetRank, `ef-t${round}`);

  // Guarantee at least 2 valid pairs summing to targetRank
  const pondCards: PokerCard[] = [];
  const possibleFirsts: number[] = [];
  for (let a = 1; a < targetRank; a++) {
    if (targetRank - a >= 1) possibleFirsts.push(a);
  }
  const chosenA = pickRandom(possibleFirsts, rng);
  const chosenB = targetRank - chosenA;
  pondCards.push(createCard('heart', chosenA as CardRank, `ef-${round}-p1`));
  pondCards.push(createCard('diamond', chosenB as CardRank, `ef-${round}-p2`));

  const chosenC = pickRandom(possibleFirsts, rng);
  const chosenD = targetRank - chosenC;
  pondCards.push(createCard('spade', chosenC as CardRank, `ef-${round}-p3`));
  pondCards.push(createCard('club', chosenD as CardRank, `ef-${round}-p4`));

  // Add 2 extra filler cards
  for (let k = 0; k < 2; k++) {
    const fillerRank = (Math.floor(rng() * (targetRank - 1)) + 1) as CardRank;
    pondCards.push(createCard(suits[k % suits.length], fillerRank, `ef-${round}-f${k}`));
  }

  return {
    targetCard,
    pond: shuffleCards(pondCards, rng),
  };
}

export function initEatSmallFishGame(
  difficulty: Difficulty,
  rng: () => number = Math.random,
): EatSmallFishState {
  const { targetCard, pond } = generateFishRoundPond(difficulty, 1, rng);
  return {
    difficulty,
    round: 1,
    totalRounds: 4,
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
  const { targetCard, pond } = generateFishRoundPond(state.difficulty, nextRound, rng);
  return {
    ...state,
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
