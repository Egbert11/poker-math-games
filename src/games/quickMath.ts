import { createCard, pickRandom, shuffleCards } from '../lib/deck';
import type { CardRank, Difficulty, PokerCard } from '../types/poker';

export type QuickMathMode = 'classic' | 'add-only';
export type MathOp = '+' | '-';

export interface QuickMathRound {
  babyCard: PokerCard;
  aiCard: PokerCard;
  operator: MathOp;
  leftNum: number;
  rightNum: number;
  answer: number;
  options: number[];
}

export interface QuickMathState {
  difficulty: Difficulty;
  mode: QuickMathMode;
  round: number;
  totalRounds: number;
  question: QuickMathRound;
  babyScore: number;
  aiScore: number;
  roundWinner: 'baby' | 'ai' | null;
  status: 'playing' | 'round-result' | 'finished';
}

export function generateQuickMathRound(
  difficulty: Difficulty,
  mode: QuickMathMode,
  round: number,
  rng: () => number = Math.random,
): QuickMathRound {
  const maxRank = difficulty === 'gentle' ? 5 : 9;
  const operator: MathOp =
    mode === 'add-only' ? '+' : rng() < 0.55 ? '+' : '-';

  // Red suits for addition, black suits for subtraction so the classic rule is unmistakable!
  const suits =
    operator === '+'
      ? (['heart', 'diamond'] as const)
      : (['spade', 'club'] as const);

  const r1 = (Math.floor(rng() * maxRank) + 1) as CardRank;
  const r2 = (Math.floor(rng() * maxRank) + 1) as CardRank;

  const babyCard = createCard(pickRandom([...suits], rng), r1, `qmb${round}`);
  const aiCard = createCard(pickRandom([...suits], rng), r2, `qma${round}`);

  const leftNum = operator === '-' ? Math.max(r1, r2) : r1;
  const rightNum = operator === '-' ? Math.min(r1, r2) : r2;
  const answer = operator === '+' ? leftNum + rightNum : leftNum - rightNum;

  const candidateWrong = new Set<number>();
  let guard = 0;
  while (candidateWrong.size < (difficulty === 'gentle' ? 2 : 3) && guard < 30) {
    guard += 1;
    const offset = pickRandom([-2, -1, 1, 2, 3], rng);
    const val = answer + offset;
    if (val >= 0 && val <= maxRank * 2 && val !== answer) {
      candidateWrong.add(val);
    }
  }
  const options = shuffleCards([answer, ...Array.from(candidateWrong)], rng);

  return {
    babyCard,
    aiCard,
    operator,
    leftNum,
    rightNum,
    answer,
    options,
  };
}

export function initQuickMathGame(
  difficulty: Difficulty,
  mode?: QuickMathMode,
  rng: () => number = Math.random,
): QuickMathState {
  const resolvedMode: QuickMathMode = mode ?? (difficulty === 'gentle' ? 'add-only' : 'classic');
  return {
    difficulty,
    mode: resolvedMode,
    round: 1,
    totalRounds: 6,
    question: generateQuickMathRound(difficulty, resolvedMode, 1, rng),
    babyScore: 0,
    aiScore: 0,
    roundWinner: null,
    status: 'playing',
  };
}

export function answerQuickMath(
  state: QuickMathState,
  value: number,
  who: 'baby' | 'ai',
): { nextState: QuickMathState; correct: boolean } {
  if (state.status !== 'playing') {
    return { nextState: state, correct: false };
  }
  if (value !== state.question.answer) {
    return { nextState: state, correct: false };
  }

  return {
    correct: true,
    nextState: {
      ...state,
      babyScore: who === 'baby' ? state.babyScore + 1 : state.babyScore,
      aiScore: who === 'ai' ? state.aiScore + 1 : state.aiScore,
      roundWinner: who,
      status: 'round-result',
    },
  };
}

export function nextQuickMathRound(
  state: QuickMathState,
  rng: () => number = Math.random,
): QuickMathState {
  if (state.round >= state.totalRounds) {
    return { ...state, status: 'finished' };
  }
  const nextRound = state.round + 1;
  return {
    ...state,
    round: nextRound,
    question: generateQuickMathRound(state.difficulty, state.mode, nextRound, rng),
    roundWinner: null,
    status: 'playing',
  };
}
