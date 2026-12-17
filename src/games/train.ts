import { createDeck, shuffleCards } from '../lib/deck';
import type { Difficulty, PokerCard } from '../types/poker';

export type PlayerRole = 'baby' | 'ai';

export interface TrainPendingCapture {
  actor: PlayerRole;
  playedCard: PokerCard;
  startIndex: number;
  endIndex: number;
  capturedCount: number;
}

export interface TrainGameState {
  difficulty: Difficulty;
  babyHand: PokerCard[];
  aiHand: PokerCard[];
  track: PokerCard[];
  babyCollected: PokerCard[];
  aiCollected: PokerCard[];
  turn: PlayerRole;
  pendingCapture: TrainPendingCapture | null;
  lastAction: {
    actor: PlayerRole;
    playedCard: PokerCard;
    matchedIndices: [number, number] | null;
    capturedCount: number;
  } | null;
  status: 'playing' | 'finished';
}

export function initTrainGame(
  difficulty: Difficulty,
  rng: () => number = Math.random,
): TrainGameState {
  // Gentle: 40 cards (1-10 x 4 suits, 20 each). Challenge: full 52 cards (1-K x 4 suits, 26 each).
  const maxRank = difficulty === 'gentle' ? 10 : 13;
  const deck = shuffleCards(createDeck({ minRank: 1, maxRank, seedPrefix: 'tr' }), rng);
  const half = Math.floor(deck.length / 2);
  return {
    difficulty,
    babyHand: deck.slice(0, half),
    aiHand: deck.slice(half, half * 2),
    track: [],
    babyCollected: [],
    aiCollected: [],
    turn: 'baby',
    pendingCapture: null,
    lastAction: null,
    status: 'playing',
  };
}

/**
 * Step 1: Places the actor's top card visibly onto the end of the train track.
 * If it matches an earlier card on the track, records `pendingCapture` without removing cards yet.
 */
export function placeTrainCardOnTrack(
  state: TrainGameState,
  actor: PlayerRole,
): TrainGameState {
  if (state.status !== 'playing' || state.turn !== actor || state.pendingCapture !== null) {
    return state;
  }

  const hand = actor === 'baby' ? state.babyHand : state.aiHand;
  if (hand.length === 0) {
    const otherHand = actor === 'baby' ? state.aiHand : state.babyHand;
    if (otherHand.length === 0) {
      return { ...state, status: 'finished' };
    }
    return { ...state, turn: actor === 'baby' ? 'ai' : 'baby' };
  }

  const [playedCard, ...restHand] = hand;
  const matchIdx = state.track.findIndex((c) => c.rank === playedCard.rank);
  const nextTrack = [...state.track, playedCard];

  const nextBabyHand = actor === 'baby' ? restHand : state.babyHand;
  const nextAiHand = actor === 'ai' ? restHand : state.aiHand;

  if (matchIdx !== -1) {
    const endIdx = nextTrack.length - 1;
    const capturedCount = endIdx - matchIdx + 1;
    return {
      ...state,
      babyHand: nextBabyHand,
      aiHand: nextAiHand,
      track: nextTrack,
      pendingCapture: {
        actor,
        playedCard,
        startIndex: matchIdx,
        endIndex: endIdx,
        capturedCount,
      },
      lastAction: {
        actor,
        playedCard,
        matchedIndices: [matchIdx, endIdx],
        capturedCount,
      },
    };
  }

  const bothEmpty = nextBabyHand.length === 0 && nextAiHand.length === 0;
  const nextActor: PlayerRole = actor === 'baby' ? 'ai' : 'baby';
  const nextActorHand = nextActor === 'baby' ? nextBabyHand : nextAiHand;

  return {
    ...state,
    babyHand: nextBabyHand,
    aiHand: nextAiHand,
    track: nextTrack,
    pendingCapture: null,
    turn: bothEmpty ? actor : nextActorHand.length > 0 ? nextActor : actor,
    lastAction: {
      actor,
      playedCard,
      matchedIndices: null,
      capturedCount: 0,
    },
    status: bothEmpty ? 'finished' : 'playing',
  };
}

/**
 * Step 2: Sweeps the highlighted `pendingCapture` range from the track into the actor's pile.
 */
export function resolveTrainCapture(state: TrainGameState): TrainGameState {
  if (!state.pendingCapture) return state;

  const { actor, playedCard, startIndex, endIndex, capturedCount } = state.pendingCapture;
  const captured = state.track.slice(startIndex, endIndex + 1);
  const nextTrack = state.track.slice(0, startIndex);

  const nextBabyCollected =
    actor === 'baby' ? [...state.babyCollected, ...captured] : state.babyCollected;
  const nextAiCollected =
    actor === 'ai' ? [...state.aiCollected, ...captured] : state.aiCollected;

  const bothEmpty = state.babyHand.length === 0 && state.aiHand.length === 0;
  const nextActor: PlayerRole = actor === 'baby' ? 'ai' : 'baby';
  const nextActorHand = nextActor === 'baby' ? state.babyHand : state.aiHand;

  return {
    ...state,
    track: nextTrack,
    babyCollected: nextBabyCollected,
    aiCollected: nextAiCollected,
    pendingCapture: null,
    turn: bothEmpty ? actor : nextActorHand.length > 0 ? nextActor : actor,
    lastAction: {
      actor,
      playedCard,
      matchedIndices: [startIndex, endIndex],
      capturedCount,
    },
    status: bothEmpty ? 'finished' : 'playing',
  };
}

/**
 * Convenience single-step helper (places card and immediately resolves any capture).
 */
export function playTrainTurn(state: TrainGameState, actor: PlayerRole): TrainGameState {
  if (state.pendingCapture) return state;
  const placed = placeTrainCardOnTrack(state, actor);
  return placed.pendingCapture ? resolveTrainCapture(placed) : placed;
}
