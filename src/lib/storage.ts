import type { CompanionId, Difficulty, GameId, StarsProgress } from '../types/poker';

const STARS_KEY = 'poker-math-stars-v1';
const SETTINGS_KEY = 'poker-math-settings-v1';

export interface UserSettings {
  muted: boolean;
  speechEnabled: boolean;
  musicEnabled: boolean;
  musicVolume: number;
  difficulty: Difficulty;
  companion: CompanionId;
}

const DEFAULT_SETTINGS: UserSettings = {
  muted: false,
  speechEnabled: true,
  musicEnabled: true,
  musicVolume: 25,
  difficulty: 'gentle',
  companion: 'dino',
};

export function loadStars(): StarsProgress {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STARS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object') {
      return parsed as StarsProgress;
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

export function saveGameStars(gameId: GameId, starsEarned: number): StarsProgress {
  const current = loadStars();
  const prev = current[gameId] ?? 0;
  const next: StarsProgress = {
    ...current,
    [gameId]: prev + starsEarned,
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STARS_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
  }
  return next;
}

export function loadSettings(): UserSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : DEFAULT_SETTINGS.muted,
      speechEnabled:
        typeof parsed.speechEnabled === 'boolean'
          ? parsed.speechEnabled
          : DEFAULT_SETTINGS.speechEnabled,
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : DEFAULT_SETTINGS.musicEnabled,
      musicVolume:
        typeof parsed.musicVolume === 'number' && Number.isFinite(parsed.musicVolume)
          ? Math.min(100, Math.max(0, Math.round(parsed.musicVolume / 5) * 5))
          : DEFAULT_SETTINGS.musicVolume,
      difficulty:
        parsed.difficulty === 'challenge' || parsed.difficulty === 'gentle'
          ? parsed.difficulty
          : DEFAULT_SETTINGS.difficulty,
      companion:
        parsed.companion === 'bear' || parsed.companion === 'dino'
          ? parsed.companion
          : DEFAULT_SETTINGS.companion,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}
