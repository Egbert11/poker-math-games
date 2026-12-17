import { describe, expect, it } from 'vitest';
import {
  collectBigFishRound,
  flipBigFishRound,
  revealBigFishCards,
  initBigFishGame,
} from './bigFish';
import {
  hitBlackjack21,
  initBlackjack21Game,
  standBlackjack21,
  stepAiBlackjack21,
} from './blackjack21';
import {
  doesCardMatchBasket,
  initCardSortGame,
  sortBabyCard,
  stepAiCardSort,
} from './cardSort';
import {
  findPondPairs,
  initEatSmallFishGame,
  selectPondFish,
  stepAiEatFish,
} from './eatSmallFish';
import {
  applyNextJokerSwap,
  initFindJokerGame,
  pickJokerSlot,
} from './findJoker';
import {
  findValidMakeTenPairs,
  flipMakeTenCard,
  initMakeTenGame,
  selectMakeTenCard,
  stepAiMakeTenTurn,
  endBabyMakeTenTurn,
} from './makeTen';
import {
  initMissingCardGame,
  resolveAiGuess,
  startDarkPhase,
  submitMissingGuess,
} from './missingCard';
import {
  claimMultiplesSlap,
  initMultiplesGame,
  isMultipleRelation,
  playMultiplesCard,
} from './multiples';
import {
  initNumberCodeGame,
  stepAiNumberCode,
  tapNumberCodeCard,
} from './numberCode';
import {
  getNextNeededRank,
  initNumberDragonGame,
  placeDragonCard,
  stepAiDragon,
} from './numberDragon';
import {
  answerPatternQuestion,
  initPatternFindGame,
  nextPatternRound,
  stepAiPatternAnswer,
} from './patternFind';
import {
  answerQuickMath,
  initQuickMathGame,
  nextQuickMathRound,
} from './quickMath';
import { initTrainGame, placeTrainCardOnTrack, playTrainTurn, resolveTrainCapture } from './train';
import { createCard } from '../lib/deck';

const fixedRng = () => 0.4;

describe('13 poker math game engines', () => {
  it('1. train: deals 40/52 cards, plays turns, and captures cards between matching ranks', () => {
    let state = initTrainGame('gentle', fixedRng);
    expect(state.babyHand).toHaveLength(20);
    expect(state.aiHand).toHaveLength(20);
    const challengeState = initTrainGame('challenge', fixedRng);
    expect(challengeState.babyHand).toHaveLength(26);
    expect(challengeState.aiHand).toHaveLength(26);
    // Construct deterministic capture scenario
    state = {
      ...state,
      babyHand: [createCard('heart', 4, 'b1')],
      aiHand: [createCard('spade', 4, 'a1')],
      track: [createCard('diamond', 2, 't1')],
      turn: 'baby',
    };
    const afterBaby = playTrainTurn(state, 'baby');
    expect(afterBaby.track).toHaveLength(2);
    const placed = placeTrainCardOnTrack(afterBaby, 'ai');
    expect(placed.status).toBe('playing');
    expect(placed.track.map((card) => card.rank)).toEqual([2, 4, 4]);
    expect(placed.pendingCapture).toMatchObject({ startIndex: 1, endIndex: 2, capturedCount: 2 });
    expect(placed.aiCollected).toHaveLength(0);
    expect(placeTrainCardOnTrack(placed, 'ai')).toBe(placed);
    expect(playTrainTurn(placed, 'baby')).toBe(placed);
    const afterAi = resolveTrainCapture(placed);
    expect(resolveTrainCapture(afterAi)).toBe(afterAi);
    expect(afterAi.aiCollected).toHaveLength(2);
    expect(afterAi.track).toHaveLength(1);
    expect(afterAi.status).toBe('finished');
  });

  it('2. big-fish: deals 40/52 cards, compares ranks, and handles tie-breakers', () => {
    let state = initBigFishGame('gentle', fixedRng);
    expect(state.babyDeck).toHaveLength(20);
    expect(state.aiDeck).toHaveLength(20);
    const challengeState = initBigFishGame('challenge', fixedRng);
    expect(challengeState.babyDeck).toHaveLength(26);
    expect(challengeState.aiDeck).toHaveLength(26);
    state = {
      ...state,
      babyDeck: [createCard('heart', 5, 'b1'), createCard('heart', 9, 'b2')],
      aiDeck: [createCard('spade', 5, 'a1'), createCard('spade', 3, 'a2')],
    };
    const tieState = flipBigFishRound(state);
    expect(tieState.roundWinner).toBe('tie');
    expect(tieState.isTieBreaker).toBe(true);
    expect(tieState.pot).toHaveLength(2);

    const comparing = revealBigFishCards(tieState);
    expect(comparing.status).toBe('comparing');
    expect(comparing.pot).toHaveLength(4);
    expect(comparing.babyWon).toHaveLength(0);
    expect(revealBigFishCards(comparing)).toBe(comparing);
    expect(flipBigFishRound(comparing)).toBe(comparing);
    const winState = collectBigFishRound(comparing);
    expect(collectBigFishRound(winState)).toBe(winState);
    expect(winState.babyCard).toBeNull();
    expect(winState.aiCard).toBeNull();
    expect(winState.roundWinner).toBe('baby');
    expect(winState.babyWon).toHaveLength(4);
    expect(winState.status).toBe('finished');
  });

  it('3. number-dragon: supports 1-10 (16 pool) & 1-13 (20 pool) ascending/descending dragons', () => {
    let asc = initNumberDragonGame('gentle', 'asc', fixedRng);
    expect(asc.targetSequence).toHaveLength(10);
    expect(asc.babyPool).toHaveLength(16);
    expect(getNextNeededRank(asc, 'baby')).toBe(1);
    const wrong = placeDragonCard(asc, 'baby', asc.babyPool.find((c) => c.rank === 5)!.id);
    expect(wrong.correct).toBe(false);

    for (let r = 1; r <= 10; r++) {
      const card = asc.babyPool.find((c) => c.rank === r)!;
      asc = placeDragonCard(asc, 'baby', card.id).nextState;
    }
    expect(asc.status).toBe('finished');
    expect(asc.winner).toBe('baby');

    let desc = initNumberDragonGame('challenge', 'desc', fixedRng);
    expect(desc.targetSequence).toHaveLength(13);
    expect(desc.babyPool).toHaveLength(20);
    expect(getNextNeededRank(desc, 'ai')).toBe(13);
    desc = stepAiDragon(desc);
    expect(desc.aiPlaced[0].rank).toBe(13);
  });

  it('4. card-sort: validates two-color and four-suit sorting', () => {
    expect(doesCardMatchBasket(createCard('heart', 2), 'red', 'two-color')).toBe(true);
    expect(doesCardMatchBasket(createCard('spade', 2), 'red', 'two-color')).toBe(false);
    expect(doesCardMatchBasket(createCard('club', 2), 'club', 'four-suit')).toBe(true);

    let state = initCardSortGame('gentle', 'two-color', fixedRng);
    expect(state.babyQueue).toHaveLength(20);
    expect(initCardSortGame('challenge', 'four-suit', fixedRng).babyQueue).toHaveLength(40);
    const top = state.babyQueue[0];
    const correctBasket = top.suit === 'heart' || top.suit === 'diamond' ? 'red' : 'black';
    const wrongBasket = correctBasket === 'red' ? 'black' : 'red';
    expect(sortBabyCard(state, wrongBasket).correct).toBe(false);

    while (state.babyQueue.length > 0) {
      const card = state.babyQueue[0];
      const basket = card.suit === 'heart' || card.suit === 'diamond' ? 'red' : 'black';
      state = sortBabyCard(state, basket).nextState;
    }
    expect(state.status).toBe('finished');
    expect(state.winner).toBe('baby');

    const aiStep = stepAiCardSort(initCardSortGame('gentle', 'two-color', fixedRng));
    expect(aiStep.aiSortedCount).toBe(1);
  });

  it('5. missing-card: lays out 6/8 cards with 6/8 choices and scores detective turns', () => {
    const init = initMissingCardGame('gentle', fixedRng);
    expect(init.cards).toHaveLength(6);
    expect(init.choices).toHaveLength(6);
    expect(init.hiddenCardIds).toHaveLength(1);
    const challengeInit = initMissingCardGame('challenge', fixedRng);
    expect(challengeInit.cards).toHaveLength(8);
    expect(challengeInit.choices).toHaveLength(8);
    const dark = startDarkPhase(init, fixedRng);
    expect(dark.choices).toHaveLength(6);
    expect(dark.phase).toBe('dark');
    const guessPhase = { ...dark, phase: 'guess' as const };
    const result = submitMissingGuess(guessPhase, dark.hiddenCardIds[0]);
    expect(result.phase).toBe('round-result');
    expect(result.lastRoundCorrect).toBe(true);
    expect(result.babyScore).toBe(1);

    const aiRound = {
      ...guessPhase,
      detective: 'ai' as const,
      babyScore: 0,
      aiScore: 0,
    };
    const aiResolved = resolveAiGuess(aiRound, () => 0.1);
    expect(aiResolved.aiScore).toBe(1);
  });

  it('6. number-code: spreads 12/18 cards and tracks sequence progress for baby and AI', () => {
    let state = initNumberCodeGame('gentle', fixedRng);
    expect(state.code).toHaveLength(3);
    expect(state.babyCards).toHaveLength(12);
    const challengeCode = initNumberCodeGame('challenge', fixedRng);
    expect(challengeCode.code).toHaveLength(5);
    expect(challengeCode.babyCards).toHaveLength(18);
    const wrongDigit = ([1, 2, 3, 4, 5, 6] as const).find((d) => d !== state.code[0])!;
    expect(tapNumberCodeCard(state, 'baby', wrongDigit).correct).toBe(false);

    for (const digit of state.code) {
      state = tapNumberCodeCard(state, 'baby', digit).nextState;
    }
    expect(state.status).toBe('round-won');
    expect(state.babyScore).toBe(1);

    const aiState = stepAiNumberCode(initNumberCodeGame('challenge', fixedRng));
    expect(aiState.aiProgress).toBe(1);
  });

  it('7. pattern-find: generates 7/8-card pattern rows with 5/6 options and scores answers', () => {
    let state = initPatternFindGame('gentle', fixedRng);
    expect(state.question.sequence).toHaveLength(7);
    expect(state.question.options).toHaveLength(5);
    const challengePattern = initPatternFindGame('challenge', fixedRng);
    expect(challengePattern.question.sequence).toHaveLength(8);
    expect(challengePattern.question.options).toHaveLength(6);
    const answered = answerPatternQuestion(state, state.question.answerCard.id, 'baby');
    expect(answered.lastCorrect).toBe(true);
    expect(answered.babyScore).toBe(1);

    const round2 = nextPatternRound(answered, fixedRng);
    expect(round2.round).toBe(2);
    expect(round2.turn).toBe('ai');
    const aiAnswered = stepAiPatternAnswer(round2, () => 0.1);
    expect(aiAnswered.aiScore).toBe(1);
  });

  it('8. make-ten: uses 40/52-card decks with 8/10 visible table cards and replenishes on flip', () => {
    let state = initMakeTenGame('gentle', 5, fixedRng);
    expect(state.tableCards).toHaveLength(8);
    expect(state.tableCards.length + state.deck.length).toBe(40);
    const challengeTen = initMakeTenGame('challenge', 10, fixedRng);
    expect(challengeTen.tableCards).toHaveLength(10);
    expect(challengeTen.tableCards.length + challengeTen.deck.length).toBe(52);

    state = {
      ...state,
      tableCards: [createCard('heart', 2, 'm1'), createCard('spade', 3, 'm2')],
    };
    expect(findValidMakeTenPairs(state.tableCards, 5)).toHaveLength(1);
    const [idA, idB] = state.tableCards.map((c) => c.id);
    const firstSelect = selectMakeTenCard(state, idA);
    const secondSelect = selectMakeTenCard(firstSelect.nextState, idB);
    expect(secondSelect.matched).toBe(true);
    expect(secondSelect.nextState.babyCollected).toHaveLength(2);

    const flipped = flipMakeTenCard(secondSelect.nextState);
    expect(flipped.tableCards).toHaveLength(8);
    const aiTurnState = endBabyMakeTenTurn(flipped);
    expect(aiTurnState.turn).toBe('ai');
    const afterAi = stepAiMakeTenTurn(aiTurnState, fixedRng);
    expect(afterAi.turn).toBe('baby');
  });

  it('9. quick-math: deals from 40/52-card draw decks for add-only & classic red+/black- rounds', () => {
    const gentleState = initQuickMathGame('gentle', 'add-only', fixedRng);
    expect(gentleState.totalDeckSize).toBe(40);
    expect(gentleState.deck).toHaveLength(38);
    const state = initQuickMathGame('challenge', 'classic', fixedRng);
    expect(state.totalDeckSize).toBe(52);
    expect(state.deck).toHaveLength(50);
    const wrongAns = state.question.options.find((o) => o !== state.question.answer)!;
    expect(answerQuickMath(state, wrongAns, 'baby').correct).toBe(false);

    const right = answerQuickMath(state, state.question.answer, 'baby');
    expect(right.correct).toBe(true);
    expect(right.nextState.babyScore).toBe(1);

    const next = nextQuickMathRound(right.nextState, fixedRng);
    expect(next.round).toBe(2);
  });

  it('10. eat-small-fish: deals 8/12-card solvable ponds from 40/52-card decks', () => {
    const state = initEatSmallFishGame('gentle', fixedRng);
    expect(state.pond).toHaveLength(8);
    expect(state.pond.length + 1 + state.deck.length).toBe(40);
    const challengeFish = initEatSmallFishGame('challenge', fixedRng);
    expect(challengeFish.pond).toHaveLength(12);
    expect(challengeFish.pond.length + 1 + challengeFish.deck.length).toBe(52);
    const pairs = findPondPairs(state.pond, state.targetCard.rank);
    expect(pairs.length).toBeGreaterThanOrEqual(1);

    const [idA, idB] = pairs[0];
    const s1 = selectPondFish(state, idA, fixedRng);
    const s2 = selectPondFish(s1.nextState, idB, fixedRng);
    expect(s2.ate).toBe(true);
    expect(s2.nextState.babyEatenPairs).toBe(1);
    expect(s2.nextState.turn).toBe('ai');

    const afterAi = stepAiEatFish(s2.nextState, () => 0.1);
    expect(afterAi.turn).toBe('baby');
  });

  it('11. find-joker: lays out 4/6 cards, tracks joker across swaps, and scores guesses', () => {
    let state = initFindJokerGame('gentle', 'slow', fixedRng);
    expect(state.slots).toHaveLength(4);
    expect(state.swapSteps).toHaveLength(5);
    expect(initFindJokerGame('challenge', 'medium', fixedRng).slots).toHaveLength(6);
    state = { ...state, phase: 'shuffling' };
    while (state.phase === 'shuffling') {
      state = applyNextJokerSwap(state);
    }
    expect(state.phase).toBe('guess');
    const jokerIdx = state.slots.findIndex((c) => c.id === state.jokerCardId);
    const revealed = pickJokerSlot(state, jokerIdx, () => 0.99);
    expect(revealed.phase).toBe('reveal');
    expect(revealed.babyScore).toBe(1);
  });

  it('12. multiples: detects 2x/3x relations and awards middle cards on slap', () => {
    expect(isMultipleRelation(2, 4)).toBe(2);
    expect(isMultipleRelation(9, 3)).toBe(3);
    expect(isMultipleRelation(4, 5)).toBeNull();

    let state = initMultiplesGame('gentle', fixedRng);
    expect(state.babyHand).toHaveLength(20);
    expect(state.aiHand).toHaveLength(20);
    expect(initMultiplesGame('challenge', fixedRng).babyHand).toHaveLength(26);
    state = {
      ...state,
      babyHand: [createCard('heart', 2, 'mp1'), createCard('heart', 6, 'mp3')],
      aiHand: [createCard('spade', 5, 'mp2')],
      track: [],
      turn: 'baby',
    };
    state = playMultiplesCard(state, 'baby');
    state = playMultiplesCard(state, 'ai');
    state = playMultiplesCard(state, 'baby');
    expect(state.activeMatch).not.toBeNull();
    expect(state.activeMatch?.factor).toBe(3);
    const slapped = claimMultiplesSlap(state, 'baby');
    expect(slapped.success).toBe(true);
    expect(slapped.nextState.babyCollected).toHaveLength(3);
  });

  it('13. blackjack-21: calculates sums, detects bust (>21), and resolves round', () => {
    let state = initBlackjack21Game('gentle', fixedRng);
    expect(state.babyCards).toHaveLength(2);
    expect(state.aiCards).toHaveLength(2);
    expect(state.deck).toHaveLength(36);
    expect(initBlackjack21Game('challenge', fixedRng).deck).toHaveLength(48);
    state = {
      ...state,
      deck: [createCard('heart', 10, 'bj1'), createCard('spade', 10, 'bj2')],
      babyCards: [createCard('diamond', 9, 'b1'), createCard('club', 8, 'b2')],
      babyTotal: 17,
      aiCards: [createCard('heart', 7, 'a1')],
      aiTotal: 7,
      turn: 'baby',
    };
    // Baby hits 10 -> 27 -> bust!
    const busted = hitBlackjack21(state, 'baby');
    expect(busted.babyBusted).toBe(true);
    expect(busted.status).toBe('round-result');
    expect(busted.roundWinner).toBe('ai');

    // Standing flow
    const stood = standBlackjack21(state, 'baby');
    expect(stood.babyStand).toBe(true);
    expect(stood.turn).toBe('ai');
    const aiStepped = stepAiBlackjack21(stood);
    expect(aiStepped.aiTotal).toBe(17);
  });
});
