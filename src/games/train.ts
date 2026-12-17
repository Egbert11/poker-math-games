import { createDeck, shuffleCards } from '../lib/deck';
import type { Difficulty, PokerCard } from '../types/poker';

export type PlayerRole = 'baby' | 'ai';

export interface TrainGameState {
  difficulty: Difficulty;
  babyHand: PokerCard[];
  aiHand: PokerCard[];
  track: PokerCard[];
  babyCollected: PokerCard[];
  aiCollected: PokerCard[];
  turn: PlayerRole;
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
  const maxRank = difficulty === 'gentle' ? 6 : 10;
  const deck = shuffleCards(
    createDeck({
      minRank: 1,
      maxRank,
      suits: difficulty === 'gentle' ? ['heart', 'spade', 'diamond'] : ['heart', 'spade', 'diamond', 'club'],
      seedPrefix: 'tr',
    }),
    rng,
  );
  const half = Math.floor(deck.length / 2);
  return {
    difficulty,
    babyHand: deck.slice(0, half),
    aiHand: deck.slice(half, half * 2),
    track: [],
    babyCollected: [],
    aiCollected: [],
    turn: 'baby',
    lastAction: null,
    status: 'playing',
  };
}

export function playTrainTurn(state: TrainGameState, actor: PlayerRole): TrainGameState {
  if (state.status !== 'playing' || state.turn !== actor) return state;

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
  const nextTrackRaw = [...state.track, playedCard];

  let nextTrack = nextTrackRaw;
  let captured: PokerCard[] = [];
  let matchedIndices: [number, number] | null = null;

  if (matchIdx !== -1) {
    const endIdx = nextTrackRaw.length - 1;
    captured = nextTrackRaw.slice(matchIdx, endIdx + 1);
    nextTrack = nextTrackRaw.slice(0, matchIdx);
    matchedIndices = [matchIdx, endIdx];
  }

  const nextBabyHand = actor === 'baby' ? restHand : state.babyHand;
  const nextAiHand = actor === 'ai' ? restHand : state.aiHand;
  const nextBabyCollected =
    actor === 'baby' ? [...state.babyCollected, ...captured] : state.babyCollected;
  const nextAiCollected =
    actor === 'ai' ? [...state.aiCollected, ...captured] : state.aiCollected;

  const bothEmpty = nextBabyHand.length === 0 && nextAiHand.length === 0;
  const nextActor: PlayerRole = actor === 'baby' ? 'ai' : 'baby';
  const nextActorHand = nextActor === 'baby' ? nextBabyHand : nextAiHand;

  return {
    ...state,
    babyHand: nextBabyHand,
    aiHand: nextAiHand,
    track: nextTrack,
    babyCollected: nextBabyCollected,
    aiCollected: nextAiCollected,
    turn: bothEmpty ? actor : nextActorHand.length > 0 ? nextActor : actor,
    lastAction: {
      actor,
      playedCard,
      matchedIndices,
      capturedCount: captured.length,
    },
    status: bothEmpty ? 'finished' : 'playing',
  };
}
