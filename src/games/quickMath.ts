import { createCard, createDeck, getSuitColor, pickRandom, shuffleCards } from '../lib/deck';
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
  deck: PokerCard[];
  totalDeckSize: number;
  round: number;
  totalRounds: number;
  question: QuickMathRound;
  babyScore: number;
  aiScore: number;
  roundWinner: 'baby' | 'ai' | null;
  status: 'playing' | 'round-result' | 'finished';
}

function buildQuickMathDeck(
  difficulty: Difficulty,
  mode: QuickMathMode,
  rng: () => number,
): PokerCard[] {
  // Gentle: full 40-card deck (1-10 x 4 suits). Challenge: full 52-card deck (1-13 x 4 suits).
  const maxRank = difficulty === 'gentle' ? 10 : 13;
  const rawDeck = shuffleCards(createDeck({ minRank: 1, maxRank, seedPrefix: 'qm' }), rng);

  if (mode === 'add-only') {
    return rawDeck;
  }

  // Classic mode: pair red cards with red (+) and black cards with black (-) so all 40/52 cards are used!
  const redCards = rawDeck.filter((c) => getSuitColor(c.suit) === 'red');
  const blackCards = rawDeck.filter((c) => getSuitColor(c.suit) === 'black');
  const pairs: [PokerCard, PokerCard][] = [];

  for (let i = 0; i + 1 < redCards.length; i += 2) {
    pairs.push([redCards[i], redCards[i + 1]]);
  }
  for (let i = 0; i + 1 < blackCards.length; i += 2) {
    pairs.push([blackCards[i], blackCards[i + 1]]);
  }

  return shuffleCards(pairs, rng).flat();
}

function buildOptionsForAnswer(
  answer: number,
  maxPossible: number,
  difficulty: Difficulty,
  rng: () => number,
): number[] {
  const wrongCount = difficulty === 'gentle' ? 2 : 3;
  const offsets = shuffleCards([-4, -3, -2, -1, 1, 2, 3, 4, 5], rng);
  const candidateWrong: number[] = [];

  for (const offset of offsets) {
    const val = answer + offset;
    if (val >= 0 && val <= maxPossible && val !== answer && !candidateWrong.includes(val)) {
      candidateWrong.push(val);
      if (candidateWrong.length >= wrongCount) break;
    }
  }

  for (let fallback = 0; candidateWrong.length < wrongCount && fallback <= maxPossible; fallback++) {
    if (fallback !== answer && !candidateWrong.includes(fallback)) {
      candidateWrong.push(fallback);
    }
  }

  return shuffleCards([answer, ...candidateWrong], rng);
}

export function createRoundFromCards(
  cardA: PokerCard,
  cardB: PokerCard,
  difficulty: Difficulty,
  mode: QuickMathMode,
  rng: () => number = Math.random,
): QuickMathRound {
  const maxRank = difficulty === 'gentle' ? 10 : 13;
  const isRedPair = getSuitColor(cardA.suit) === 'red';
  const operator: MathOp = mode === 'add-only' ? '+' : isRedPair ? '+' : '-';

  const [firstCard, secondCard] =
    operator === '-' && cardB.rank > cardA.rank ? [cardB, cardA] : [cardA, cardB];

  const leftNum = firstCard.rank;
  const rightNum = secondCard.rank;
  const answer = operator === '+' ? leftNum + rightNum : leftNum - rightNum;
  const options = buildOptionsForAnswer(answer, maxRank * 2, difficulty, rng);

  return {
    babyCard: firstCard,
    aiCard: secondCard,
    operator,
    leftNum,
    rightNum,
    answer,
    options,
  };
}

export function generateQuickMathRound(
  difficulty: Difficulty,
  mode: QuickMathMode,
  round: number,
  rng: () => number = Math.random,
): QuickMathRound {
  const maxRank = difficulty === 'gentle' ? 10 : 13;
  const operator: MathOp = mode === 'add-only' ? '+' : rng() < 0.5 ? '+' : '-';
  const suits =
    operator === '+' ? (['heart', 'diamond'] as const) : (['spade', 'club'] as const);
  const r1 = (Math.floor(rng() * maxRank) + 1) as CardRank;
  const r2 = (Math.floor(rng() * maxRank) + 1) as CardRank;
  const c1 = createCard(pickRandom([...suits], rng), r1, `qmb${round}`);
  const c2 = createCard(pickRandom([...suits], rng), r2, `qma${round}`);
  return createRoundFromCards(c1, c2, difficulty, mode, rng);
}

export function initQuickMathGame(
  difficulty: Difficulty,
  mode?: QuickMathMode,
  rng: () => number = Math.random,
): QuickMathState {
  const resolvedMode: QuickMathMode = mode ?? (difficulty === 'gentle' ? 'add-only' : 'classic');
  const fullDeck = buildQuickMathDeck(difficulty, resolvedMode, rng);
  const totalDeckSize = fullDeck.length; // 40 in gentle, 52 in challenge
  const totalRounds = Math.floor(totalDeckSize / 2); // 20 rounds in gentle, 26 rounds in challenge
  const [cardA, cardB, ...restDeck] = fullDeck;

  return {
    difficulty,
    mode: resolvedMode,
    deck: restDeck,
    totalDeckSize,
    round: 1,
    totalRounds,
    question: createRoundFromCards(cardA, cardB, difficulty, resolvedMode, rng),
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
  if (state.round >= state.totalRounds || state.deck.length < 2) {
    return { ...state, status: 'finished' };
  }
  const nextRound = state.round + 1;
  const [cardA, cardB, ...restDeck] = state.deck;
  return {
    ...state,
    deck: restDeck,
    round: nextRound,
    question: createRoundFromCards(cardA, cardB, state.difficulty, state.mode, rng),
    roundWinner: null,
    status: 'playing',
  };
}
