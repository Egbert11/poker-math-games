import { createDeck, shuffleCards } from '../lib/deck';
import type { Difficulty, PokerCard } from '../types/poker';

export interface BigFishState {
  difficulty: Difficulty;
  babyDeck: PokerCard[];
  aiDeck: PokerCard[];
  babyCard: PokerCard | null;
  aiCard: PokerCard | null;
  pot: PokerCard[];
  babyWon: PokerCard[];
  aiWon: PokerCard[];
  roundWinner: 'baby' | 'ai' | 'tie' | null;
  isTieBreaker: boolean;
  status: 'ready' | 'revealed' | 'finished';
}

export function initBigFishGame(
  difficulty: Difficulty,
  rng: () => number = Math.random,
): BigFishState {
  const maxRank = difficulty === 'gentle' ? 9 : 13;
  const suits =
    difficulty === 'gentle'
      ? (['heart', 'spade'] as const)
      : (['heart', 'spade', 'diamond', 'club'] as const);
  const deck = shuffleCards(
    createDeck({
      minRank: 1,
      maxRank,
      suits: [...suits],
      seedPrefix: 'bf',
    }),
    rng,
  );
  // Keep rounds brisk and engaging for kids (16 cards total in gentle, 24 in challenge)
  const cap = difficulty === 'gentle' ? 16 : 24;
  const trimmed = deck.slice(0, Math.min(cap, deck.length - (deck.length % 2)));
  const half = trimmed.length / 2;

  return {
    difficulty,
    babyDeck: trimmed.slice(0, half),
    aiDeck: trimmed.slice(half),
    babyCard: null,
    aiCard: null,
    pot: [],
    babyWon: [],
    aiWon: [],
    roundWinner: null,
    isTieBreaker: false,
    status: 'ready',
  };
}

export function flipBigFishRound(state: BigFishState): BigFishState {
  if (state.status === 'finished') return state;
  if (state.babyDeck.length === 0 || state.aiDeck.length === 0) {
    return { ...state, status: 'finished' };
  }

  const [babyCard, ...restBaby] = state.babyDeck;
  const [aiCard, ...restAi] = state.aiDeck;
  const nextPot = [...state.pot, babyCard, aiCard];

  let roundWinner: 'baby' | 'ai' | 'tie';
  if (babyCard.rank > aiCard.rank) {
    roundWinner = 'baby';
  } else if (aiCard.rank > babyCard.rank) {
    roundWinner = 'ai';
  } else {
    roundWinner = 'tie';
  }

  const nextBabyWon = roundWinner === 'baby' ? [...state.babyWon, ...nextPot] : state.babyWon;
  const nextAiWon = roundWinner === 'ai' ? [...state.aiWon, ...nextPot] : state.aiWon;

  const isOut = restBaby.length === 0 || restAi.length === 0;
  // If tie happens on the very last card, split pot fairly (1 each)
  let finalBabyWon = nextBabyWon;
  let finalAiWon = nextAiWon;
  let finalPot = roundWinner === 'tie' ? nextPot : [];

  if (isOut && roundWinner === 'tie') {
    const halfPot = Math.ceil(nextPot.length / 2);
    finalBabyWon = [...nextBabyWon, ...nextPot.slice(0, halfPot)];
    finalAiWon = [...nextAiWon, ...nextPot.slice(halfPot)];
    finalPot = [];
  }

  return {
    ...state,
    babyDeck: restBaby,
    aiDeck: restAi,
    babyCard,
    aiCard,
    pot: finalPot,
    babyWon: finalBabyWon,
    aiWon: finalAiWon,
    roundWinner,
    isTieBreaker: !isOut && roundWinner === 'tie',
    status: isOut ? 'finished' : 'revealed',
  };
}
