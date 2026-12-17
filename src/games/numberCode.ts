import { createCard, shuffleCards } from '../lib/deck';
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

export function createNumberCodeRound(
  difficulty: Difficulty,
  round: number,
  totalRounds: number,
  babyScore: number,
  aiScore: number,
  rng: () => number = Math.random,
): NumberCodeState {
  const maxRank = difficulty === 'gentle' ? 6 : 9;
  const codeLength = difficulty === 'gentle' ? 3 : 4;
  const availableRanks = Array.from({ length: maxRank }, (_, i) => (i + 1) as CardRank);
  const shuffledRanks = shuffleCards(availableRanks, rng);
  const code = shuffledRanks.slice(0, codeLength);

  const babyCards = shuffleCards(
    availableRanks.map((r) => createCard('heart', r, `ncb${round}-${r}`)),
    rng,
  );
  const aiCards = shuffleCards(
    availableRanks.map((r) => createCard('spade', r, `nca${round}-${r}`)),
    rng,
  );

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
  return createNumberCodeRound(difficulty, 1, 3, 0, 0, rng);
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
