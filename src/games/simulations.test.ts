import { beforeEach, describe, expect, it } from 'vitest';
import { loadSettings, loadStars, saveGameStars, saveSettings } from '../lib/storage';
import { initBigFishGame, flipBigFishRound } from './bigFish';
import { initBlackjack21Game, sumPoints21 } from './blackjack21';
import { initCardSortGame, sortBabyCard, stepAiCardSort } from './cardSort';
import { findPondPairs, initEatSmallFishGame } from './eatSmallFish';
import { applyNextJokerSwap, initFindJokerGame } from './findJoker';
import { endBabyMakeTenTurn, flipMakeTenCard, initMakeTenGame, stepAiMakeTenTurn } from './makeTen';
import { initMissingCardGame, startDarkPhase } from './missingCard';
import { initMultiplesGame, isMultipleRelation } from './multiples';
import { initNumberCodeGame } from './numberCode';
import { initNumberDragonGame, stepAiDragon } from './numberDragon';
import { initPatternFindGame } from './patternFind';
import { initQuickMathGame } from './quickMath';
import { initTrainGame, playTrainTurn } from './train';
import type { Difficulty } from '../types/poker';

const DIFFICULTIES: Difficulty[] = ['gentle', 'challenge'];

/** Small deterministic LCG so simulations are reproducible. */
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const RNGS: [string, () => number][] = [
  ['always-zero', () => 0],
  ['constant-0.4', () => 0.4],
  ['almost-one', () => 0.999999],
  ['lcg-7', lcg(7)],
  ['math-random', Math.random],
];

describe('engine initialisers never hang or throw (any rng, any difficulty)', () => {
  for (const [name, rng] of RNGS) {
    for (const difficulty of DIFFICULTIES) {
      it(`${name} / ${difficulty}`, () => {
        expect(initTrainGame(difficulty, rng).babyHand.length).toBeGreaterThan(0);
        expect(initBigFishGame(difficulty, rng).babyDeck.length).toBeGreaterThan(0);
        expect(initNumberDragonGame(difficulty, 'asc', rng).babyPool).toHaveLength(10);
        expect(initCardSortGame(difficulty, 'two-color', rng).babyQueue.length).toBeGreaterThan(0);
        expect(initMissingCardGame(difficulty, rng).hiddenCardIds.length).toBeGreaterThanOrEqual(1);
        expect(initNumberCodeGame(difficulty, rng).code.length).toBeGreaterThanOrEqual(3);
        expect(initPatternFindGame(difficulty, rng).question.sequence.length).toBeGreaterThan(0);
        expect(initMakeTenGame(difficulty, 10, rng).tableCards).toHaveLength(4);
        expect(initQuickMathGame(difficulty, 'classic', rng).question.options.length).toBeGreaterThan(1);
        expect(findPondPairs(initEatSmallFishGame(difficulty, rng).pond, 1).length).toBeGreaterThanOrEqual(0);
        expect(initMultiplesGame(difficulty, rng).babyHand.length).toBeGreaterThan(0);
        expect(initBlackjack21Game(difficulty, rng).deck.length).toBeGreaterThan(0);
        for (const speed of ['slow', 'medium', 'fast'] as const) {
          const joker = initFindJokerGame(difficulty, speed, rng);
          for (const [a, b] of joker.swapSteps) {
            expect(a).not.toBe(b);
            expect(a).toBeGreaterThanOrEqual(0);
            expect(b).toBeLessThan(joker.slots.length);
          }
        }
      });
    }
  }
});

describe('full-game simulations terminate with consistent card counts', () => {
  for (const difficulty of DIFFICULTIES) {
    it(`train (${difficulty}) conserves every card`, () => {
      let state = initTrainGame(difficulty, lcg(42));
      const total = state.babyHand.length + state.aiHand.length;
      for (let i = 0; i < 500 && state.status === 'playing'; i++) {
        state = playTrainTurn(state, state.turn);
      }
      expect(state.status).toBe('finished');
      expect(state.track.length + state.babyCollected.length + state.aiCollected.length).toBe(total);
    });

    it(`big-fish (${difficulty}) ends with every card won by someone`, () => {
      let state = initBigFishGame(difficulty, lcg(3));
      const total = state.babyDeck.length + state.aiDeck.length;
      for (let i = 0; i < 200 && state.status !== 'finished'; i++) {
        state = flipBigFishRound(state);
      }
      expect(state.status).toBe('finished');
      expect(state.babyWon.length + state.aiWon.length + state.pot.length).toBe(total);
    });

    it(`make-ten (${difficulty}) finishes when the deck runs out`, () => {
      let state = initMakeTenGame(difficulty, 10, lcg(11));
      for (let i = 0; i < 400 && state.status === 'playing'; i++) {
        if (state.turn === 'baby') {
          state = flipMakeTenCard(state);
          state = endBabyMakeTenTurn(state);
        } else {
          state = stepAiMakeTenTurn(state, lcg(i + 1));
        }
      }
      expect(state.status).toBe('finished');
    });

    it(`number-dragon (${difficulty}) AI alone completes the dragon`, () => {
      let state = initNumberDragonGame(difficulty, 'desc', lcg(5));
      for (let i = 0; i < 50 && state.status === 'playing'; i++) {
        state = stepAiDragon(state);
      }
      expect(state.aiPlaced.map((c) => c.rank)).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
      expect(state.status).toBe('finished');
      expect(state.winner).toBe('ai');
    });

    it(`card-sort (${difficulty}) AI alone clears its queue`, () => {
      let state = initCardSortGame(difficulty, 'four-suit', lcg(9));
      for (let i = 0; i < 100 && state.status === 'playing'; i++) {
        state = stepAiCardSort(state);
      }
      expect(state.status).toBe('finished');
      expect(state.winner).toBe('ai');
    });
  }

  it('card-sort rejects a wrong basket without advancing the queue', () => {
    const state = initCardSortGame('gentle', 'two-color', lcg(1));
    const top = state.babyQueue[0];
    const wrong = top.suit === 'heart' || top.suit === 'diamond' ? 'black' : 'red';
    const res = sortBabyCard(state, wrong);
    expect(res.correct).toBe(false);
    expect(res.nextState.babyQueue).toHaveLength(state.babyQueue.length);
  });
});

describe('small rule helpers', () => {
  it('missing-card hides more cards on challenge than gentle', () => {
    const easy = startDarkPhase(initMissingCardGame('gentle', lcg(2)), lcg(2));
    const hard = startDarkPhase(initMissingCardGame('challenge', lcg(2)), lcg(2));
    expect(easy.hiddenCardIds.length).toBe(1);
    expect(hard.hiddenCardIds.length).toBe(2);
  });

  it('multiples relation is symmetric and ignores equal ranks', () => {
    expect(isMultipleRelation(3, 6)).toBe(2);
    expect(isMultipleRelation(6, 3)).toBe(2);
    expect(isMultipleRelation(3, 9)).toBe(3);
    expect(isMultipleRelation(5, 5)).toBeNull();
  });

  it('blackjack points are 1-10 for pips and sum correctly', () => {
    const state = initBlackjack21Game('gentle', lcg(8));
    expect(sumPoints21(state.babyCards)).toBe(state.babyTotal);
  });

  it('find-joker swaps keep all cards and keep the joker id', () => {
    let state = initFindJokerGame('challenge', 'fast', lcg(4));
    const ids = state.slots.map((c) => c.id).sort();
    state = { ...state, phase: 'shuffling' };
    for (let i = 0; i < 20 && state.phase === 'shuffling'; i++) {
      state = applyNextJokerSwap(state);
    }
    expect(state.phase).toBe('guess');
    expect(state.slots.map((c) => c.id).sort()).toEqual(ids);
    expect(state.slots.some((c) => c.id === state.jokerCardId)).toBe(true);
  });
});

describe('storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('accumulates stars per game and persists them', () => {
    expect(loadStars()).toEqual({});
    saveGameStars('train', 2);
    const next = saveGameStars('train', 3);
    expect(next.train).toBe(5);
    expect(loadStars().train).toBe(5);
  });

  it('returns safe defaults and sanitises corrupted settings', () => {
    expect(loadSettings()).toMatchObject({ difficulty: 'gentle', companion: 'dino', muted: false });
    window.localStorage.setItem('poker-math-settings-v1', '{"difficulty":"insane","companion":3}');
    expect(loadSettings()).toMatchObject({ difficulty: 'gentle', companion: 'dino' });
    window.localStorage.setItem('poker-math-settings-v1', 'not json');
    expect(loadSettings().difficulty).toBe('gentle');
  });

  it('round-trips saved settings', () => {
    saveSettings({ muted: true, speechEnabled: false, difficulty: 'challenge', companion: 'bear' });
    expect(loadSettings()).toEqual({
      muted: true,
      speechEnabled: false,
      difficulty: 'challenge',
      companion: 'bear',
    });
  });
});
