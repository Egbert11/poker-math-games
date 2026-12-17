import type { CompanionId, Difficulty } from '../types/poker';

export interface GameViewProps {
  difficulty: Difficulty;
  companion: CompanionId;
  muted: boolean;
  restartKey: number;
  onFinishGame: (starsEarned: number) => void;
  onBackToLobby: () => void;
}
