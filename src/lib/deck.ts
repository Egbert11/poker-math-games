import type { CardRank, PokerCard, Suit, SuitColor } from '../types/poker';

export const FOUR_SUITS: Suit[] = ['heart', 'spade', 'diamond', 'club'];

export const SUIT_NAMES: Record<Suit, string> = {
  heart: '红桃',
  diamond: '方块',
  spade: '黑桃',
  club: '梅花',
  joker: '大王',
};

export function getSuitColor(suit: Suit): SuitColor {
  if (suit === 'heart' || suit === 'diamond') return 'red';
  if (suit === 'joker') return 'rainbow';
  return 'black';
}

export function getRankDisplay(rank: CardRank, aceAsNumber = true): string {
  if (rank === 14) return '王';
  if (rank === 11) return 'J';
  if (rank === 12) return 'Q';
  if (rank === 13) return 'K';
  if (rank === 1) return aceAsNumber ? '1' : 'A';
  return String(rank);
}

export function getRankSpeech(rank: CardRank): string {
  if (rank === 14) return '大王';
  if (rank === 11) return '11，J';
  if (rank === 12) return '12，Q';
  if (rank === 13) return '13，K';
  return String(rank);
}

export function createCard(suit: Suit, rank: CardRank, uidSuffix = ''): PokerCard {
  const id = `${suit}-${rank}${uidSuffix ? `-${uidSuffix}` : ''}`;
  return { id, suit, rank };
}

export interface DeckOptions {
  minRank?: number;
  maxRank?: number;
  suits?: Suit[];
  copiesPerCombo?: number;
  includeJoker?: boolean;
  seedPrefix?: string;
}

export function createDeck(options: DeckOptions = {}): PokerCard[] {
  const {
    minRank = 1,
    maxRank = 10,
    suits = FOUR_SUITS,
    copiesPerCombo = 1,
    includeJoker = false,
    seedPrefix = 'c',
  } = options;

  const cards: PokerCard[] = [];
  let seq = 0;

  for (let copy = 0; copy < copiesPerCombo; copy++) {
    for (const suit of suits) {
      for (let r = minRank; r <= maxRank; r++) {
        seq += 1;
        cards.push(createCard(suit, r as CardRank, `${seedPrefix}${seq}`));
      }
    }
  }

  if (includeJoker) {
    seq += 1;
    cards.push(createCard('joker', 14, `${seedPrefix}${seq}`));
  }

  return cards;
}

export function shuffleCards<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickRandom<T>(items: readonly T[], rng: () => number = Math.random): T {
  return items[Math.floor(rng() * items.length)];
}
