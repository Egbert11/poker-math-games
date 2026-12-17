import { createDeck, shuffleCards } from '../lib/deck';
import type { Difficulty, PokerCard } from '../types/poker';

export type MissingPhase = 'memorize' | 'dark' | 'guess' | 'round-result' | 'finished';

export interface MissingCardState {
  difficulty: Difficulty;
  round: number;
  totalRounds: number;
  detective: 'baby' | 'ai'; // Who guesses this round
  phase: MissingPhase;
  cards: PokerCard[];
  hiddenCardIds: string[];
  choices: PokerCard[];
  selectedChoiceIds: string[];
  babyScore: number;
  aiScore: number;
  lastRoundCorrect: boolean | null;
}

export function generateMissingRound(
  difficulty: Difficulty,
  round: number,
  totalRounds: number,
  detective: 'baby' | 'ai',
  babyScore: number,
  aiScore: number,
  rng: () => number = Math.random,
): MissingCardState {
  const pool = shuffleCards(
    createDeck({
      minRank: 1,
      maxRank: difficulty === 'gentle' ? 8 : 13,
      suits: ['heart', 'spade', 'diamond', 'club'],
      seedPrefix: `mc${round}`,
    }),
    rng,
  );

  // Deduplicate by rank so guessing is super unambiguous for kids
  const uniqueRankCards: PokerCard[] = [];
  const seenRanks = new Set<number>();
  for (const card of pool) {
    if (!seenRanks.has(card.rank)) {
      seenRanks.add(card.rank);
      uniqueRankCards.push(card);
    }
  }

  const displayCount = difficulty === 'gentle' ? 4 : 5;
  const hideCount = difficulty === 'gentle' ? 1 : 2;
  const cards = uniqueRankCards.slice(0, displayCount);
  const shuffledForHide = shuffleCards(cards, rng);
  const hiddenCards = shuffledForHide.slice(0, hideCount);
  const hiddenIds = hiddenCards.map((c) => c.id);

  const distractors = uniqueRankCards.slice(displayCount, displayCount + 3);
  const choices = shuffleCards([...hiddenCards, ...distractors], rng);

  return {
    difficulty,
    round,
    totalRounds,
    detective,
    phase: 'memorize',
    cards,
    hiddenCardIds: detective === 'baby' ? hiddenIds : [], // When baby is quizzer, baby can pick or auto-pick
    choices,
    selectedChoiceIds: [],
    babyScore,
    aiScore,
    lastRoundCorrect: null,
  };
}

export function initMissingCardGame(
  difficulty: Difficulty,
  rng: () => number = Math.random,
): MissingCardState {
  return generateMissingRound(difficulty, 1, 4, 'baby', 0, 0, rng);
}

export function selectQuizzerHideCard(
  state: MissingCardState,
  cardId: string,
): MissingCardState {
  if (state.detective !== 'ai' || state.phase !== 'memorize') return state;
  const targetCount = state.difficulty === 'gentle' ? 1 : 2;
  const exists = state.hiddenCardIds.includes(cardId);
  const nextHidden = exists
    ? state.hiddenCardIds.filter((id) => id !== cardId)
    : state.hiddenCardIds.length < targetCount
      ? [...state.hiddenCardIds, cardId]
      : [...state.hiddenCardIds.slice(1), cardId];

  return { ...state, hiddenCardIds: nextHidden };
}

export function startDarkPhase(
  state: MissingCardState,
  rng: () => number = Math.random,
): MissingCardState {
  let hiddenIds = state.hiddenCardIds;
  const targetCount = state.difficulty === 'gentle' ? 1 : 2;
  if (hiddenIds.length < targetCount) {
    const remaining = shuffleCards(
      state.cards.filter((c) => !hiddenIds.includes(c.id)),
      rng,
    );
    hiddenIds = [...hiddenIds, ...remaining.slice(0, targetCount - hiddenIds.length).map((c) => c.id)];
  }
  const hiddenCards = state.cards.filter((c) => hiddenIds.includes(c.id));
  const extraChoices = state.choices.filter((c) => !hiddenIds.includes(c.id)).slice(0, 3);
  const choices = shuffleCards([...hiddenCards, ...extraChoices], rng);

  return {
    ...state,
    hiddenCardIds: hiddenIds,
    choices,
    phase: 'dark',
  };
}

export function submitMissingGuess(
  state: MissingCardState,
  choiceId: string,
): MissingCardState {
  if (state.phase !== 'guess') return state;
  const already = state.selectedChoiceIds.includes(choiceId);
  const nextSelected = already
    ? state.selectedChoiceIds.filter((id) => id !== choiceId)
    : [...state.selectedChoiceIds, choiceId];

  if (nextSelected.length < state.hiddenCardIds.length) {
    return { ...state, selectedChoiceIds: nextSelected };
  }

  const allCorrect =
    nextSelected.length === state.hiddenCardIds.length &&
    nextSelected.every((id) => state.hiddenCardIds.includes(id));

  const nextBabyScore =
    state.detective === 'baby' && allCorrect ? state.babyScore + 1 : state.babyScore;
  const nextAiScore =
    state.detective === 'ai' && allCorrect ? state.aiScore + 1 : state.aiScore;

  return {
    ...state,
    selectedChoiceIds: nextSelected,
    babyScore: nextBabyScore,
    aiScore: nextAiScore,
    lastRoundCorrect: allCorrect,
    phase: 'round-result',
  };
}

export function resolveAiGuess(
  state: MissingCardState,
  rng: () => number = Math.random,
): MissingCardState {
  if (state.detective !== 'ai' || state.phase !== 'guess') return state;
  const accuracy = state.difficulty === 'gentle' ? 0.55 : 0.8;
  const willSucceed = rng() < accuracy;

  let picks: string[];
  if (willSucceed) {
    picks = [...state.hiddenCardIds];
  } else {
    const wrongChoices = state.choices.filter((c) => !state.hiddenCardIds.includes(c.id));
    picks = wrongChoices.slice(0, state.hiddenCardIds.length).map((c) => c.id);
    if (picks.length < state.hiddenCardIds.length) {
      picks = [...state.hiddenCardIds];
    }
  }

  const allCorrect = picks.every((id) => state.hiddenCardIds.includes(id));
  return {
    ...state,
    selectedChoiceIds: picks,
    aiScore: allCorrect ? state.aiScore + 1 : state.aiScore,
    lastRoundCorrect: allCorrect,
    phase: 'round-result',
  };
}
