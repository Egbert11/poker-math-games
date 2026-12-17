import { createCard, FOUR_SUITS, shuffleCards } from '../lib/deck';
import type { CardRank, Difficulty, PokerCard } from '../types/poker';

export type JokerSpeed = 'slow' | 'medium' | 'fast';
export type JokerPhase = 'memorize' | 'shuffling' | 'guess' | 'reveal' | 'finished';

export interface FindJokerState {
  difficulty: Difficulty;
  speed: JokerSpeed;
  round: number;
  totalRounds: number;
  phase: JokerPhase;
  slots: PokerCard[];
  jokerCardId: string;
  swapSteps: [number, number][];
  currentSwapStep: number;
  babyPickIndex: number | null;
  aiPickIndex: number | null;
  babyScore: number;
  aiScore: number;
}

export function createJokerRound(
  difficulty: Difficulty,
  speed: JokerSpeed,
  round: number,
  totalRounds: number,
  babyScore: number,
  aiScore: number,
  rng: () => number = Math.random,
): FindJokerState {
  // Gentle: 4 cards laid out. Challenge: 6 cards laid out.
  const slotCount = difficulty === 'gentle' ? 4 : 6;
  const candidateRanks: CardRank[] =
    difficulty === 'gentle'
      ? [1, 2, 3, 5, 6, 8, 9, 10]
      : [1, 3, 5, 7, 9, 10, 11, 12, 13];
  const decoyRanks = shuffleCards<CardRank>(candidateRanks, rng).slice(0, slotCount - 1);
  const joker = createCard('joker', 14, `fj${round}`);

  const rawSlots = shuffleCards(
    [
      joker,
      ...decoyRanks.map((r, i) => createCard(FOUR_SUITS[i % FOUR_SUITS.length], r, `fjd${round}-${i}`)),
    ],
    rng,
  );

  // Richer swap choreography for expanded card rows
  const swapCount =
    difficulty === 'gentle'
      ? speed === 'slow'
        ? 5
        : speed === 'medium'
          ? 7
          : 9
      : speed === 'slow'
        ? 6
        : speed === 'medium'
          ? 8
          : 11;
  const swapSteps: [number, number][] = [];
  let prevPairKey = '';
  for (let s = 0; s < swapCount; s++) {
    const a = Math.min(slotCount - 1, Math.floor(rng() * slotCount));
    // Pick a distinct partner slot deterministically (no rejection loop, safe for any rng).
    let b = (a + 1 + Math.min(slotCount - 2, Math.floor(rng() * (slotCount - 1)))) % slotCount;
    const key = `${Math.min(a, b)}-${Math.max(a, b)}`;
    if (key === prevPairKey && slotCount >= 3) {
      b = (b + 1) % slotCount;
      if (b === a) b = (b + 1) % slotCount;
    }
    prevPairKey = `${Math.min(a, b)}-${Math.max(a, b)}`;
    swapSteps.push([a, b]);
  }

  return {
    difficulty,
    speed,
    round,
    totalRounds,
    phase: 'memorize',
    slots: rawSlots,
    jokerCardId: joker.id,
    swapSteps,
    currentSwapStep: 0,
    babyPickIndex: null,
    aiPickIndex: null,
    babyScore,
    aiScore,
  };
}

export function initFindJokerGame(
  difficulty: Difficulty,
  speed?: JokerSpeed,
  rng: () => number = Math.random,
): FindJokerState {
  const defaultSpeed: JokerSpeed = speed ?? (difficulty === 'gentle' ? 'slow' : 'medium');
  return createJokerRound(difficulty, defaultSpeed, 1, 6, 0, 0, rng);
}

export function applyNextJokerSwap(state: FindJokerState): FindJokerState {
  if (state.phase !== 'shuffling') return state;
  if (state.currentSwapStep >= state.swapSteps.length) {
    return { ...state, phase: 'guess' };
  }

  const [a, b] = state.swapSteps[state.currentSwapStep];
  const nextSlots = [...state.slots];
  [nextSlots[a], nextSlots[b]] = [nextSlots[b], nextSlots[a]];
  const nextStep = state.currentSwapStep + 1;

  return {
    ...state,
    slots: nextSlots,
    currentSwapStep: nextStep,
    phase: nextStep >= state.swapSteps.length ? 'guess' : 'shuffling',
  };
}

export function pickJokerSlot(
  state: FindJokerState,
  slotIndex: number,
  rng: () => number = Math.random,
): FindJokerState {
  if (state.phase !== 'guess') return state;
  const jokerIndex = state.slots.findIndex((c) => c.id === state.jokerCardId);
  const babyCorrect = slotIndex === jokerIndex;

  // Partner also makes a guess based on speed & difficulty
  const aiAccuracy =
    state.difficulty === 'gentle'
      ? 0.55
      : state.speed === 'fast'
        ? 0.7
        : 0.82;
  let aiPickIndex: number;
  if (rng() < aiAccuracy) {
    aiPickIndex = jokerIndex;
  } else {
    const others = state.slots
      .map((_, i) => i)
      .filter((i) => i !== jokerIndex);
    aiPickIndex = others[Math.floor(rng() * others.length)] ?? jokerIndex;
  }
  const aiCorrect = aiPickIndex === jokerIndex;

  return {
    ...state,
    babyPickIndex: slotIndex,
    aiPickIndex,
    babyScore: babyCorrect ? state.babyScore + 1 : state.babyScore,
    aiScore: aiCorrect ? state.aiScore + 1 : state.aiScore,
    phase: 'reveal',
  };
}
