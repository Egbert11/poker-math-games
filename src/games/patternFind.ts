import { createCard, FOUR_SUITS, pickRandom, shuffleCards } from '../lib/deck';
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

  // Gentle: 7-card sequence & 5 option cards (ranks 1..10).
  // Challenge: 8-card sequence & 6 option cards (ranks 1..13).
  const seqLength = difficulty === 'gentle' ? 7 : 8;
  const maxRank = difficulty === 'gentle' ? 10 : 13;
  const ranksPool: CardRank[] = Array.from({ length: maxRank }, (_, i) => (i + 1) as CardRank);
  const shuffledRanks = shuffleCards(ranksPool, rng);

  let fullRanks: CardRank[] = [];
  let hintLabel = '';

  if (kind === 'ABAB') {
    const [a, b] = shuffledRanks;
    fullRanks = Array.from({ length: seqLength }, (_, i) => (i % 2 === 0 ? a : b));
    hintLabel = 'A - B - A - B 交替排队';
  } else if (kind === 'AABB') {
    const [a, b] = shuffledRanks;
    const cycle = [a, a, b, b];
    fullRanks = Array.from({ length: seqLength }, (_, i) => cycle[i % cycle.length]);
    hintLabel = '两个一样排在一起 (AA-BB)';
  } else if (kind === 'ASC') {
    const maxStart = Math.max(1, maxRank - seqLength + 1);
    const start = Math.floor(rng() * maxStart) + 1;
    fullRanks = Array.from({ length: seqLength }, (_, d) => (start + d) as CardRank);
    hintLabel = '数字每次加 1 慢慢长大';
  } else {
    const [a, b, c] = shuffledRanks;
    const cycle = [a, b, c];
    fullRanks = Array.from({ length: seqLength }, (_, i) => cycle[i % cycle.length]);
    hintLabel = '三个一组重复排队 (ABC)';
  }

  const sequence = fullRanks.map((rank, i) =>
    createCard(
      kind === 'ABAB' || kind === 'AABB'
        ? FOUR_SUITS[rank % 2 === 0 ? 0 : 1]
        : FOUR_SUITS[i % 2],
      rank,
      `pf${round}-${i}`,
    ),
  );

  const missingIndex =
    difficulty === 'gentle'
      ? seqLength - 1
      : Math.floor(rng() * 4) + (seqLength - 4); // index 4..7
  const answerCard = sequence[missingIndex];

  const distractorCount = difficulty === 'gentle' ? 4 : 5;
  const wrongRanks = shuffledRanks
    .filter((r) => r !== answerCard.rank)
    .slice(0, distractorCount);
  const distractors = wrongRanks.map((r, i) =>
    createCard(FOUR_SUITS[(i + 1) % FOUR_SUITS.length], r, `pfd${round}-${i}`),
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
    totalRounds: 6,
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
