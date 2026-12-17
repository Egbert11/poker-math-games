import { createDeck, shuffleCards } from '../lib/deck';
import type { Difficulty, PokerCard } from '../types/poker';

export interface MultiplesMatch {
  startIndex: number;
  endIndex: number;
  factor: 2 | 3;
}

export interface MultiplesState {
  difficulty: Difficulty;
  babyHand: PokerCard[];
  aiHand: PokerCard[];
  track: PokerCard[];
  babyCollected: PokerCard[];
  aiCollected: PokerCard[];
  turn: 'baby' | 'ai';
  activeMatch: MultiplesMatch | null;
  lastClaimer: 'baby' | 'ai' | null;
  lastClaimCount: number;
  status: 'playing' | 'finished';
}

export function isMultipleRelation(a: number, b: number): 2 | 3 | null {
  if (a <= 0 || b <= 0) return null;
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  if (big === small * 2) return 2;
  if (big === small * 3) return 3;
  return null;
}

export function findLatestMultipleMatch(track: readonly PokerCard[]): MultiplesMatch | null {
  if (track.length < 2) return null;
  const endIdx = track.length - 1;
  const lastCard = track[endIdx];
  for (let i = endIdx - 1; i >= 0; i--) {
    const factor = isMultipleRelation(track[i].rank, lastCard.rank);
    if (factor) {
      return { startIndex: i, endIndex: endIdx, factor };
    }
  }
  return null;
}

export function initMultiplesGame(
  difficulty: Difficulty,
  rng: () => number = Math.random,
): MultiplesState {
  const maxRank = difficulty === 'gentle' ? 6 : 9;
  const deck = shuffleCards(
    createDeck({
      minRank: 1,
      maxRank,
      suits: difficulty === 'gentle' ? ['heart', 'spade', 'diamond'] : ['heart', 'spade', 'diamond', 'club'],
      seedPrefix: 'mp',
    }),
    rng,
  );
  const cap = difficulty === 'gentle' ? 16 : 24;
  const trimmed = deck.slice(0, Math.min(cap, deck.length - (deck.length % 2)));
  const half = trimmed.length / 2;

  return {
    difficulty,
    babyHand: trimmed.slice(0, half),
    aiHand: trimmed.slice(half),
    track: [],
    babyCollected: [],
    aiCollected: [],
    turn: 'baby',
    activeMatch: null,
    lastClaimer: null,
    lastClaimCount: 0,
    status: 'playing',
  };
}

export function playMultiplesCard(
  state: MultiplesState,
  actor: 'baby' | 'ai',
): MultiplesState {
  if (state.status !== 'playing' || state.turn !== actor || state.activeMatch !== null) {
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

  const [card, ...rest] = hand;
  const nextTrack = [...state.track, card];
  const match = findLatestMultipleMatch(nextTrack);

  const nextBabyHand = actor === 'baby' ? rest : state.babyHand;
  const nextAiHand = actor === 'ai' ? rest : state.aiHand;
  const bothEmpty = nextBabyHand.length === 0 && nextAiHand.length === 0;
  const nextTurn = actor === 'baby' ? 'ai' : 'baby';
  const nextActorHand = nextTurn === 'baby' ? nextBabyHand : nextAiHand;

  return {
    ...state,
    babyHand: nextBabyHand,
    aiHand: nextAiHand,
    track: nextTrack,
    activeMatch: match,
    lastClaimer: null,
    lastClaimCount: 0,
    turn: bothEmpty ? actor : nextActorHand.length > 0 ? nextTurn : actor,
    status: bothEmpty && !match ? 'finished' : 'playing',
  };
}

export function claimMultiplesSlap(
  state: MultiplesState,
  claimer: 'baby' | 'ai',
): { nextState: MultiplesState; success: boolean } {
  if (state.status !== 'playing' || !state.activeMatch) {
    return { nextState: state, success: false };
  }

  const { startIndex, endIndex } = state.activeMatch;
  const captured = state.track.slice(startIndex, endIndex + 1);
  const remainingTrack = [
    ...state.track.slice(0, startIndex),
    ...state.track.slice(endIndex + 1),
  ];

  const bothEmpty = state.babyHand.length === 0 && state.aiHand.length === 0;

  return {
    success: true,
    nextState: {
      ...state,
      track: remainingTrack,
      babyCollected:
        claimer === 'baby' ? [...state.babyCollected, ...captured] : state.babyCollected,
      aiCollected:
        claimer === 'ai' ? [...state.aiCollected, ...captured] : state.aiCollected,
      activeMatch: null,
      lastClaimer: claimer,
      lastClaimCount: captured.length,
      status: bothEmpty ? 'finished' : 'playing',
    },
  };
}
