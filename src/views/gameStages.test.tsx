import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import * as bigFish from '../games/bigFish';
import * as blackjack from '../games/blackjack21';
import * as sort from '../games/cardSort';
import * as pond from '../games/eatSmallFish';
import * as joker from '../games/findJoker';
import * as makeTen from '../games/makeTen';
import * as missing from '../games/missingCard';
import * as multiples from '../games/multiples';
import * as code from '../games/numberCode';
import * as dragon from '../games/numberDragon';
import * as pattern from '../games/patternFind';
import * as quickMath from '../games/quickMath';
import * as train from '../games/train';
import { createCard } from '../lib/deck';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

const four = createCard('heart', 4);
const six = createCard('spade', 6);
const two = createCard('diamond', 2);
const ten = createCard('club', 10);
const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const button = (name: RegExp | string) => screen.getByRole('button', { name });
const click = (name: RegExp | string) => fireEvent.click(button(name));
const pulses = () => document.querySelectorAll('.animate-capture-pulse');
const enter = (title: string) => {
  render(<App />);
  fireEvent.click(screen.getByText(title));
};
const expectFinalHold = (delay: number) => {
  tick(delay - 1);
  expect(screen.queryByRole('dialog')).toBeNull();
  tick(1);
  expect(screen.getByRole('dialog')).toBeVisible();
};

describe('game showcase stages', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.setItem('poker-math-settings-v1', JSON.stringify({ muted: true }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    localStorage.clear();
  });

  it('holds a train on the track, highlights the whole range, then collects once', () => {
    vi.spyOn(train, 'initTrainGame').mockReturnValue({
      ...train.initTrainGame('gentle'), track: [createCard('club', 4), two],
      babyHand: [four], aiHand: [],
    });
    enter('排火车');
    click(/宝宝出牌/);
    fireEvent.click(button(/展示中/));
    expect(screen.getByText('新出')).toBeVisible();
    tick(699);
    expect(pulses()).toHaveLength(0);
    tick(1);
    expect(pulses()).toHaveLength(3);
    expect(button(/收走车厢/)).toBeDisabled();
    tick(2199);
    expect(screen.getByLabelText('4 heart')).toBeVisible();
    tick(1);
    expect(screen.queryByLabelText('4 heart')).toBeNull();
    expectFinalHold(680);
  });

  it('waits for manual input to reveal each fish, advance and open the result', () => {
    vi.spyOn(bigFish, 'initBigFishGame').mockReturnValue({
      ...bigFish.initBigFishGame('gentle'), babyDeck: [four, ten], aiDeck: [six, two],
    });
    enter('大鱼吃小鱼');
    expect(screen.queryByRole('button', { name: '翻开宝宝的牌' })).toBeNull();
    click('翻开电脑伙伴的牌');
    tick(30000);
    expect(screen.getByLabelText('6 spade')).toBeVisible();
    expect(screen.queryByLabelText('4 heart')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    click('翻开宝宝的牌');
    expect(screen.getByLabelText('4 heart')).toBeVisible();
    expect(button(/亮牌中/)).toBeDisabled();
    tick(699);
    expect(screen.queryByRole('status')).toBeNull();
    tick(1);
    expect(screen.getByRole('status')).toHaveTextContent('4 < 6');
    tick(30000);
    expect(screen.getByLabelText('6 spade')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('4 < 6');
    click('下一张');
    expect(screen.queryByLabelText('6 spade')).toBeNull();
    expect(screen.queryByLabelText('2 diamond')).toBeNull();
    expect(button('电脑伙伴翻牌')).toBeEnabled();
    click('电脑伙伴翻牌');
    click('宝宝翻牌');
    tick(700);
    expect(screen.getByRole('status')).toHaveTextContent('10 > 2');
    tick(30000);
    expect(screen.queryByRole('dialog')).toBeNull();
    click('查看结果');
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it('shows both numbers and the equation before removing a final pair', () => {
    vi.spyOn(makeTen, 'initMakeTenGame').mockReturnValue({
      ...makeTen.initMakeTenGame('gentle'), tableCards: [four], deck: [six],
    });
    enter('凑十游戏');
    click(/翻牌补桌/);
    expect(button('6 spade')).toBeDisabled();
    tick(700);
    click('4 heart');
    click('6 spade');
    expect(screen.getByText(/4 \+ 6 = 10/)).toBeVisible();
    expect(pulses()).toHaveLength(2);
    expect(button(/换.*翻牌/)).toBeDisabled();
    expect(button('4 heart')).toBeDisabled();
    expectFinalHold(2200);
  });

  it('shows the partner flip separately from its selected pair', () => {
    vi.spyOn(makeTen, 'initMakeTenGame').mockReturnValue({
      ...makeTen.initMakeTenGame('gentle'), turn: 'ai', tableCards: [four], deck: [six],
    });
    vi.spyOn(Math, 'random').mockReturnValue(0.1);
    enter('凑十游戏');
    tick(650);
    expect(button('6 spade')).toBeDisabled();
    tick(700);
    expect(pulses()).toHaveLength(0);
    tick(180);
    expect(pulses()).toHaveLength(2);
    expectFinalHold(2200);
  });

  it('keeps both pond pairs in place until each player finishes showing the sum', () => {
    vi.spyOn(pond, 'initEatSmallFishGame').mockReturnValue({
      ...pond.initEatSmallFishGame('challenge'), totalRounds: 1, targetCard: ten,
      pond: [four, six, two, createCard('heart', 8)],
    });
    enter('吃小鱼');
    expect(button('4 heart')).toBeDisabled();
    tick(700);
    click('4 heart');
    click('6 spade');
    expect(pulses()).toHaveLength(2);
    tick(2200);
    expect(screen.queryByLabelText('4 heart')).toBeNull();
    tick(680);
    expect(pulses()).toHaveLength(2);
    expect(screen.getByText(/2 \+ 8 = 10/)).toBeVisible();
    expectFinalHold(2200);
  });

  it.each(['baby', 'ai'])('locks a multiples claim by %s until the range has pulsed', (actor) => {
    vi.spyOn(multiples, 'initMultiplesGame').mockReturnValue({
      ...multiples.initMultiplesGame('gentle'), track: [two, ten], babyHand: [four], aiHand: [],
    });
    enter('倍数关系');
    tick(700);
    click(/宝宝出牌/);
    expect(button(/抽走中间牌/)).toBeDisabled();
    tick(700);
    if (actor === 'baby') click(/快拍/);
    else tick(4200);
    expect(button(/收牌中/)).toBeDisabled();
    expect(pulses()).toHaveLength(3);
    expectFinalHold(2200);
  });

  it.each(['baby', 'ai'])('gives %s a reveal and a complete equation on the last question', (actor) => {
    const initial = quickMath.initQuickMathGame('gentle');
    vi.spyOn(quickMath, 'initQuickMathGame').mockReturnValue({
      ...initial, totalRounds: 1, question: quickMath.createRoundFromCards(four, six, 'gentle', 'add-only'),
    });
    enter('加减法速算');
    expect(button('10')).toBeDisabled();
    tick(700);
    if (actor === 'baby') click('10');
    else tick(6800);
    expect(screen.getByRole('status')).toHaveTextContent('4 + 6 = 10');
    expectFinalHold(2200);
  });

  it('keeps scheduling one AI draw at a time while the baby stands', () => {
    vi.spyOn(blackjack, 'initBlackjack21Game').mockReturnValue({
      ...blackjack.initBlackjack21Game('gentle'), totalRounds: 1,
      babyCards: [ten, six], babyTotal: 16, aiCards: [two, four], aiTotal: 6,
      deck: [createCard('club', 5), createCard('diamond', 6)],
    });
    enter('凑 21 点');
    tick(700);
    click(/停牌不动/);
    tick(1099);
    expect(screen.queryByLabelText('5 club')).toBeNull();
    tick(1);
    expect(screen.getByLabelText('5 club')).toBeVisible();
    expect(button(/停牌不动/)).toBeDisabled();
    tick(1100);
    expect(screen.getByLabelText('6 diamond')).toBeVisible();
    tick(1100);
    expect(screen.getByRole('status')).toHaveTextContent(/16 点.*17 点.*赢/);
    expectFinalHold(2200);
  });

  it('holds an AI draw before returning input and waits through the final bust', () => {
    vi.spyOn(blackjack, 'initBlackjack21Game').mockReturnValue({
      ...blackjack.initBlackjack21Game('gentle'), totalRounds: 1,
      babyCards: [ten, six], babyTotal: 16, aiCards: [two, four], aiTotal: 6,
      deck: [createCard('heart', 1), createCard('club', 5), createCard('diamond', 6)],
    });
    enter('凑 21 点');
    tick(700);
    click(/再抽一张/);
    tick(1100);
    expect(button(/再抽一张/)).toBeDisabled();
    tick(700);
    click(/再抽一张/);
    expect(screen.getByLabelText('6 diamond')).toBeVisible();
    expect(screen.queryByRole('status')).toBeNull();
    tick(700);
    expect(screen.getByRole('status')).toHaveTextContent(/23 点/);
    expectFinalHold(2200);
  });

  it('places the final dragon card and leaves the completed track visible', () => {
    vi.spyOn(dragon, 'initNumberDragonGame').mockReturnValue({
      ...dragon.initNumberDragonGame('gentle'), targetSequence: [4], babyPool: [four],
    });
    enter('数字接龙');
    click('4 heart');
    expect(pulses()).toHaveLength(1);
    expectFinalHold(2200);
  });

  it('shows the sorted card in its basket and blocks consecutive sorts', () => {
    vi.spyOn(sort, 'initCardSortGame').mockReturnValue({
      ...sort.initCardSortGame('gentle'), babyQueue: [four, createCard('diamond', 6)],
    });
    enter('扑克牌分类');
    click(/红色篮子/);
    expect(button(/红色篮子/)).toHaveTextContent('4');
    expect(button(/红色篮子/)).toBeDisabled();
    tick(700);
    click(/红色篮子/);
    expect(button(/红色篮子/)).toHaveTextContent('6');
    expectFinalHold(2200);
  });

  it('returns the missing card to its slot before the result', () => {
    vi.spyOn(missing, 'initMissingCardGame').mockReturnValue({
      ...missing.initMissingCardGame('gentle'), totalRounds: 1, phase: 'guess',
      cards: [four, two], hiddenCardIds: [four.id], choices: [four, six],
    });
    enter('猜猜谁不见了');
    click('4 heart');
    expect(screen.getByLabelText('4 heart')).toHaveClass('animate-match-glow');
    expectFinalHold(2200);
  });

  it('lights the entire final code and disables the input', () => {
    vi.spyOn(code, 'initNumberCodeGame').mockReturnValue({
      ...code.initNumberCodeGame('gentle'), totalRounds: 1, code: [4], babyCards: [four],
    });
    enter('数字密码');
    click('4 heart');
    expect(pulses()).toHaveLength(1);
    expect(button('4 heart')).toBeDisabled();
    expectFinalHold(2200);
  });

  it('fills the pattern gap with the correct card', () => {
    const initial = pattern.initPatternFindGame('gentle');
    vi.spyOn(pattern, 'initPatternFindGame').mockReturnValue({
      ...initial, totalRounds: 1,
      question: { ...initial.question, sequence: [two, four], missingIndex: 1, answerCard: four, options: [four, six] },
    });
    enter('找规律');
    click('4 heart');
    expect(screen.queryByText('?')).toBeNull();
    expect(screen.getByLabelText('4 heart')).toHaveClass('animate-match-glow');
    expectFinalHold(2200);
  });

  it('turns all joker slots face up even on a miss', () => {
    const initial = joker.initFindJokerGame('gentle');
    vi.spyOn(joker, 'initFindJokerGame').mockReturnValue({
      ...initial, totalRounds: 1, phase: 'guess',
      slots: [four, initial.slots.find((card) => card.id === initial.jokerCardId)!],
    });
    enter('找大王');
    click('第 1 号位置');
    expect(screen.getByLabelText('第 2 号位置')).toHaveClass('animate-match-glow');
    expect(document.querySelectorAll('.animate-card-flip')).toHaveLength(2);
    expectFinalHold(2200);
  });

  it('resets the first flip on restart and cancels the second flip timer on unmount', () => {
    enter('大鱼吃小鱼');
    click('电脑伙伴翻牌');
    click('重新开始本局');
    tick(1500);
    expect(button('电脑伙伴翻牌')).toBeEnabled();
    expect(screen.getByLabelText('背面扑克牌')).toBeVisible();
    expect(button('翻开电脑伙伴的牌')).toBeVisible();
    click('电脑伙伴翻牌');
    click('宝宝翻牌');
    click('返回游戏大厅');
    expect(vi.getTimerCount()).toBe(0);
  });
});
