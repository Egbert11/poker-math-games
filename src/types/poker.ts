export type Suit = 'spade' | 'heart' | 'club' | 'diamond' | 'joker';

export type SuitColor = 'red' | 'black' | 'rainbow';

/** Numeric card rank 1..13 (1=A, 11=J, 12=Q, 13=K) or 14 for Big Joker */
export type CardRank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface PokerCard {
  id: string;
  suit: Suit;
  rank: CardRank;
}

export type Difficulty = 'gentle' | 'challenge';

export type CompanionId = 'dino' | 'bear';

export type CompanionMood = 'happy' | 'thinking' | 'cheering' | 'surprised' | 'proud';

export type GameCategory = 'sense' | 'memory' | 'math';

export type GameId =
  | 'train'
  | 'big-fish'
  | 'number-dragon'
  | 'card-sort'
  | 'missing-card'
  | 'number-code'
  | 'pattern-find'
  | 'make-ten'
  | 'quick-math'
  | 'eat-small-fish'
  | 'find-joker'
  | 'multiples'
  | 'blackjack-21';

export interface GameMeta {
  id: GameId;
  order: number;
  title: string;
  subtitle: string;
  category: GameCategory;
  categoryLabel: string;
  skillTag: string;
  gentleTip: string;
  ruleSteps: string[];
  accentBg: string;
  accentBorder: string;
  badgeColor: string;
}

export type StarsProgress = Partial<Record<GameId, number>>;
