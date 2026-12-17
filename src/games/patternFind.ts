import { createCard, pickRandom, shuffleCards } from '../lib/deck';
import type { CardRank, Difficulty, PokerCard } from '../types/poker';

export type PatternKind = 'ABAB' | 'AABB' | 'ASC' | 'ABCABC';

export interface PatternQuestion {
  kind: PatternKind;
  hintLabel: string;
  sequence: PokerCard[];
  missingIndex: number;
  answerCard: PokerCard;
  options: PokerCard[];
}

export interface PatternFindState {
  difficulty: Difficulty;
  round: number;
  totalRounds: number;
  question: PatternQuestion;
  turn: 'baby' | 'ai';
  babyScore: number;
  aiScore: number;
  selectedOptionId: string | null;
  lastCorrect: boolean | null;
  status: 'playing' | 'round-feedback' | 'finished';
}

export function generatePatternQuestion(
  difficulty: Difficulty,
  round: number,
  rng: () => number = Math.random,
): PatternQuestion {
  const kinds: PatternKind[] =
    difficulty === 'gentle' ? ['ABAB', 'AABB', 'ASC'] : ['ABAB', 'AABB', 'ASC', 'ABCABC'];
  const kind = pickRandom(kinds, rng);

  const ranksPool: CardRank[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const shuffledRanks = shuffleCards(ranksPool, rng);

  let fullRanks: CardRank[] = [];
  let hintLabel = '';

  if (kind === 'ABAB') {
    const [a, b] = shuffledRanks;
    fullRanks = [a, b, a, b, a, b];
    hintLabel = 'A - B - A - B 交替排队';
  } else if (kind === 'AABB') {
    const [a, b] = shuffledRanks;
    fullRanks = [a, a, b, b, a, a];
    hintLabel = '两个一样排在一起 (AA-BB)';
  } else if (kind === 'ASC') {
    const start = Math.floor(rng() * (difficulty === 'gentle' ? 4 : 5)) + 1;
    fullRanks = [0, 1, 2, 3, 4, 5].map((d) => (start + d) as CardRank);
    hintLabel = '数字每次加 1 慢慢长大';
  } else {
    const [a, b, c] = shuffledRanks;
    fullRanks = [a, b, c, a, b, c];
    hintLabel = '三个一组重复排队 (ABC)';
  }

  const suitsCycle = ['heart', 'spade', 'diamond', 'club'] as const;
  const sequence = fullRanks.map((rank, i) =>
    createCard(
      kind === 'ABAB' || kind === 'AABB'
        ? suitsCycle[rank % 2 === 0 ? 0 : 1]
        : suitsCycle[i % 2],
      rank,
      `pf${round}-${i}`,
    ),
  );

  const missingIndex =
    difficulty === 'gentle' ? 5 : Math.floor(rng() * 3) + 3; // index 3, 4, or 5
  const answerCard = sequence[missingIndex];

  const wrongRanks = shuffledRanks.filter((r) => r !== answerCard.rank).slice(0, difficulty === 'gentle' ? 2 : 3);
  const distractors = wrongRanks.map((r, i) =>
    createCard(answerCard.suit, r, `pfd${round}-${i}`),
  );

  return {
    kind,
    hintLabel,
    sequence,
    missingIndex,
    answerCard,
    options: shuffleCards([answerCard, ...distractors], rng),
  };
}

export function initPatternFindGame(
  difficulty: Difficulty,
  rng: () => number = Math.random,
): PatternFindState {
  return {
    difficulty,
    round: 1,
    totalRounds: 5,
    question: generatePatternQuestion(difficulty, 1, rng),
    turn: 'baby',
    babyScore: 0,
    aiScore: 0,
    selectedOptionId: null,
    lastCorrect: null,
    status: 'playing',
  };
}

export function answerPatternQuestion(
  state: PatternFindState,
  optionId: string,
  who: 'baby' | 'ai',
): PatternFindState {
  if (state.status !== 'playing') return state;
  const isCorrect = optionId === state.question.answerCard.id;
  return {
    ...state,
    selectedOptionId: optionId,
    lastCorrect: isCorrect,
    babyScore: who === 'baby' && isCorrect ? state.babyScore + 1 : state.babyScore,
    aiScore: who === 'ai' && isCorrect ? state.aiScore + 1 : state.aiScore,
    status: 'round-feedback',
  };
}

export function nextPatternRound(
  state: PatternFindState,
  rng: () => number = Math.random,
): PatternFindState {
  if (state.round >= state.totalRounds) {
    return { ...state, status: 'finished' };
  }
  const nextRound = state.round + 1;
  return {
    ...state,
    round: nextRound,
    question: generatePatternQuestion(state.difficulty, nextRound, rng),
    turn: nextRound % 2 === 1 ? 'baby' : 'ai',
    selectedOptionId: null,
    lastCorrect: null,
    status: 'playing',
  };
}

export function stepAiPatternAnswer(
  state: PatternFindState,
  rng: () => number = Math.random,
): PatternFindState {
  if (state.status !== 'playing' || state.turn !== 'ai') return state;
  const accuracy = state.difficulty === 'gentle' ? 0.65 : 0.85;
  const pickCorrect = rng() < accuracy;
  const chosen = pickCorrect
    ? state.question.answerCard
    : state.question.options.find((o) => o.id !== state.question.answerCard.id) ??
      state.question.answerCard;
  return answerPatternQuestion(state, chosen.id, 'ai');
}
