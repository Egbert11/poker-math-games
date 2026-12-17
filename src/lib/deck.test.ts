import { describe, expect, it } from 'vitest';
import {
  createCard,
  createDeck,
  getRankDisplay,
  getRankSpeech,
  getSuitColor,
  shuffleCards,
} from './deck';

describe('deck helpers', () => {
  it('creates expected deck size with and without joker', () => {
    const basic = createDeck({ minRank: 1, maxRank: 6, suits: ['heart', 'spade'] });
    expect(basic).toHaveLength(12);

    const withJoker = createDeck({ minRank: 1, maxRank: 5, suits: ['heart'], includeJoker: true });
    expect(withJoker).toHaveLength(6);
    expect(withJoker[5].suit).toBe('joker');
    expect(withJoker[5].rank).toBe(14);
  });

  it('determines suit colors accurately', () => {
    expect(getSuitColor('heart')).toBe('red');
    expect(getSuitColor('diamond')).toBe('red');
    expect(getSuitColor('spade')).toBe('black');
    expect(getSuitColor('club')).toBe('black');
    expect(getSuitColor('joker')).toBe('rainbow');
  });

  it('formats rank display and speech labels for kids', () => {
    expect(getRankDisplay(1, true)).toBe('1');
    expect(getRankDisplay(1, false)).toBe('A');
    expect(getRankDisplay(11)).toBe('J');
    expect(getRankDisplay(12)).toBe('Q');
    expect(getRankDisplay(13)).toBe('K');
    expect(getRankDisplay(14)).toBe('王');
    expect(getRankSpeech(14)).toBe('大王');
  });

  it('shuffles without losing or duplicating elements', () => {
    const source = [
      createCard('heart', 1, '1'),
      createCard('spade', 2, '2'),
      createCard('diamond', 3, '3'),
      createCard('club', 4, '4'),
    ];
    const shuffled = shuffleCards(source, () => 0.25);
    expect(shuffled).toHaveLength(source.length);
    expect(new Set(shuffled.map((c) => c.id))).toEqual(new Set(source.map((c) => c.id)));
  });
});
