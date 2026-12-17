import { createCard, FOUR_SUITS, shuffleCards } from '../lib/deck';
import type { CardRank, Difficulty, PokerCard } from '../types/poker';

export interface NumberCodeState {
  difficulty: Difficulty;
  round: number;
  totalRounds: number;
  code: CardRank[];
  babyCards: PokerCard[];
  aiCards: PokerCard[];
  babyProgress: number;
  aiProgress: number;
  babyScore: number;
  aiScore: number;
  roundWinner: 'baby' | 'ai' | null;
  status: 'playing' | 'round-won' | 'finished';
}

function buildCodeSpread(
  availableRanks: readonly CardRank[],
  spreadSize: number,
  prefix: string,
  suitOffset: number,
  rng: () => number,
): PokerCard[] {
  const base = availableRanks.map((r, idx) =>
    createCard(FOUR_SUITS[(idx + suitOffset) % FOUR_SUITS.length], r, `${prefix}${r}`),
  );
  const extraNeeded = Math.max(0, spreadSize - base.length);
  const extraRanks = shuffleCards(availableRanks, rng).slice(0, extraNeeded);
  const extras = extraRanks.map((r, idx) =>
    createCard(
      FOUR_SUITS[(idx + suitOffset + 2) % FOUR_SUITS.length],
      r,
      `${prefix}x${idx}_${r}`,
    ),
  );
  return shuffleCards([...base, ...extras], rng);
}

export function createNumberCodeRound(
  difficulty: Difficulty,
  round: number,
  totalRounds: number,
  babyScore: number,
  aiScore: number,
  rng: () => number = Math.random,
): NumberCodeState {
  // Gentle: 12 spread cards (1..10 mixed suits), 3-digit code.
  // Challenge: 18 spread cards (1..13 A..K mixed suits), 5-digit code.
  const maxRank = difficulty === 'gentle' ? 10 : 13;
  const codeLength = difficulty === 'gentle' ? 3 : 5;
  const spreadSize = difficulty === 'gentle' ? 12 : 18;
  const availableRanks = Array.from({ length: maxRank }, (_, i) => (i + 1) as CardRank);
  const shuffledRanks = shuffleCards(availableRanks, rng);
  const code = shuffledRanks.slice(0, codeLength);

  const babyCards = buildCodeSpread(availableRanks, spreadSize, `ncb${round}_`, 0, rng);
  const aiCards = buildCodeSpread(availableRanks, spreadSize, `nca${round}_`, 1, rng);

  return {
    difficulty,
    round,
    totalRounds,
    code,
    babyCards,
    aiCards,
    babyProgress: 0,
    aiProgress: 0,
    babyScore,
    aiScore,
    roundWinner: null,
    status: 'playing',
  };
}

export function initNumberCodeGame(
  difficulty: Difficulty,
  rng: () => number = Math.random,
): NumberCodeState {
  return createNumberCodeRound(difficulty, 1, 4, 0, 0, rng);
}

export function tapNumberCodeCard(
  state: NumberCodeState,
  who: 'baby' | 'ai',
  rank: CardRank,
): { nextState: NumberCodeState; correct: boolean } {
  if (state.status !== 'playing') {
    return { nextState: state, correct: false };
  }
  const progress = who === 'baby' ? state.babyProgress : state.aiProgress;
  const expectedRank = state.code[progress];
  if (rank !== expectedRank) {
    return { nextState: state, correct: false };
  }

  const nextProgress = progress + 1;
  const roundDone = nextProgress >= state.code.length;

  const nextBabyScore = roundDone && who === 'baby' ? state.babyScore + 1 : state.babyScore;
  const nextAiScore = roundDone && who === 'ai' ? state.aiScore + 1 : state.aiScore;
  const allDone = roundDone && state.round >= state.totalRounds;

  return {
    correct: true,
    nextState: {
      ...state,
      babyProgress: who === 'baby' ? nextProgress : state.babyProgress,
      aiProgress: who === 'ai' ? nextProgress : state.aiProgress,
      babyScore: nextBabyScore,
      aiScore: nextAiScore,
      roundWinner: roundDone ? who : state.roundWinner,
      status: allDone ? 'finished' : roundDone ? 'round-won' : 'playing',
    },
  };
}

export function stepAiNumberCode(state: NumberCodeState): NumberCodeState {
  if (state.status !== 'playing') return state;
  const nextRank = state.code[state.aiProgress];
  if (!nextRank) return state;
  return tapNumberCodeCard(state, 'ai', nextRank).nextState;
}
