import { createDeck, FOUR_SUITS, shuffleCards } from '../lib/deck';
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
  distractorPool: PokerCard[];
  selectedChoiceIds: string[];
  babyScore: number;
  aiScore: number;
  lastRoundCorrect: boolean | null;
}

function buildMissingChoices(
  hiddenCards: readonly PokerCard[],
  distractorPool: readonly PokerCard[],
  difficulty: Difficulty,
  rng: () => number,
): PokerCard[] {
  const distractorCount = difficulty === 'gentle' ? 5 : 6;
  const hiddenIds = new Set(hiddenCards.map((c) => c.id));
  const hiddenRanks = new Set(hiddenCards.map((c) => c.rank));

  // Prefer unique ranks not matching hidden cards first so choices are crystal clear
  const picked: PokerCard[] = [];
  const usedIds = new Set<string>(hiddenIds);
  const usedRanks = new Set<number>(hiddenRanks);

  for (const cand of distractorPool) {
    if (picked.length >= distractorCount) break;
    if (!usedIds.has(cand.id) && !usedRanks.has(cand.rank)) {
      picked.push(cand);
      usedIds.add(cand.id);
      usedRanks.add(cand.rank);
    }
  }

  // Top up with remaining non-hidden cards from pool if needed
  for (const cand of distractorPool) {
    if (picked.length >= distractorCount) break;
    if (!usedIds.has(cand.id) && !hiddenRanks.has(cand.rank)) {
      picked.push(cand);
      usedIds.add(cand.id);
    }
  }

  return shuffleCards([...hiddenCards, ...picked], rng);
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
  // Gentle: 40-card pool (1-10 x 4 suits), 6 table cards, 1 hidden, 6 choices.
  // Challenge: 52-card pool (1-13 x 4 suits), 8 table cards, 2 hidden, 8 choices.
  const pool = shuffleCards(
    createDeck({
      minRank: 1,
      maxRank: difficulty === 'gentle' ? 10 : 13,
      suits: FOUR_SUITS,
      seedPrefix: `mc${round}_`,
    }),
    rng,
  );

  // Deduplicate table display by rank so guessing is super unambiguous for kids
  const uniqueRankCards: PokerCard[] = [];
  const leftoverCards: PokerCard[] = [];
  const seenRanks = new Set<number>();
  for (const card of pool) {
    if (!seenRanks.has(card.rank)) {
      seenRanks.add(card.rank);
      uniqueRankCards.push(card);
    } else {
      leftoverCards.push(card);
    }
  }

  const displayCount = difficulty === 'gentle' ? 6 : 8;
  const hideCount = difficulty === 'gentle' ? 1 : 2;
  const cards = uniqueRankCards.slice(0, displayCount);
  const tableIds = new Set(cards.map((c) => c.id));

  const distractorPool = [
    ...uniqueRankCards.slice(displayCount),
    ...leftoverCards.filter((c) => !tableIds.has(c.id)),
  ];

  const shuffledForHide = shuffleCards(cards, rng);
  const hiddenCards = shuffledForHide.slice(0, hideCount);
  const hiddenIds = hiddenCards.map((c) => c.id);
  const choices = buildMissingChoices(hiddenCards, distractorPool, difficulty, rng);

  return {
    difficulty,
    round,
    totalRounds,
    detective,
    phase: 'memorize',
    cards,
    hiddenCardIds: detective === 'baby' ? hiddenIds : [],
    choices,
    distractorPool,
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
  return generateMissingRound(difficulty, 1, 6, 'baby', 0, 0, rng);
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
    hiddenIds = [
      ...hiddenIds,
      ...remaining.slice(0, targetCount - hiddenIds.length).map((c) => c.id),
    ];
  }
  const hiddenCards = state.cards.filter((c) => hiddenIds.includes(c.id));
  const pool =
    state.distractorPool.length > 0
      ? state.distractorPool
      : state.choices.filter((c) => !hiddenIds.includes(c.id));
  const choices = buildMissingChoices(hiddenCards, pool, state.difficulty, rng);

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
