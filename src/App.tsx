import { useCallback, useEffect, useState } from 'react';
import { GameHeader } from './components/GameHeader';
import { GAMES_CATALOG } from './data/gamesCatalog';
import { audioEngine } from './lib/audio';
import { loadSettings, loadStars, saveGameStars, saveSettings, type UserSettings } from './lib/storage';
import type { CompanionId, Difficulty, GameId, StarsProgress } from './types/poker';
import { BigFishGameView } from './views/BigFishGameView';
import { Blackjack21GameView } from './views/Blackjack21GameView';
import { CardSortGameView } from './views/CardSortGameView';
import { EatSmallFishGameView } from './views/EatSmallFishGameView';
import { FindJokerGameView } from './views/FindJokerGameView';
import { LobbyView } from './views/LobbyView';
import { MakeTenGameView } from './views/MakeTenGameView';
import { MissingCardGameView } from './views/MissingCardGameView';
import { MultiplesGameView } from './views/MultiplesGameView';
import { NumberCodeGameView } from './views/NumberCodeGameView';
import { NumberDragonGameView } from './views/NumberDragonGameView';
import { PatternFindGameView } from './views/PatternFindGameView';
import { QuickMathGameView } from './views/QuickMathGameView';
import { TrainGameView } from './views/TrainGameView';
import type { GameViewProps } from './views/types';

export function App() {
  const [initial] = useState(() => loadSettings());
  const [difficulty, setDifficulty] = useState<Difficulty>(initial.difficulty);
  const [companion, setCompanion] = useState<CompanionId>(initial.companion);
  const [muted, setMuted] = useState<boolean>(initial.muted);
  const [musicEnabled, setMusicEnabled] = useState(initial.musicEnabled);
  const [musicVolume, setMusicVolume] = useState(initial.musicVolume);
  const [stars, setStars] = useState<StarsProgress>(() => loadStars());
  const [activeGameId, setActiveGameId] = useState<GameId | null>(null);
  const [restartKey, setRestartKey] = useState(0);

  const persist = useCallback(
    (next: Partial<UserSettings>) => {
      const updated = {
        difficulty: next.difficulty ?? difficulty,
        companion: next.companion ?? companion,
        muted: next.muted ?? muted,
        speechEnabled: !(next.muted ?? muted),
        musicEnabled: next.musicEnabled ?? musicEnabled,
        musicVolume: next.musicVolume ?? musicVolume,
      };
      saveSettings(updated);
    },
    [difficulty, companion, muted, musicEnabled, musicVolume],
  );

  useEffect(() => () => audioEngine.setMusic(false, 0), []);

  const handleToggleMuted = useCallback(() => {
    const next = !muted;
    if (next) {
      audioEngine.stopSpeech();
    } else {
      audioEngine.unlock();
      audioEngine.playTap(true);
    }
    audioEngine.setMusic(!next && musicEnabled, musicVolume / 100);
    setMuted(next);
    persist({ muted: next });
  }, [muted, musicEnabled, musicVolume, persist]);

  const musicControl = {
    enabled: musicEnabled,
    volume: musicVolume,
    onToggle: () => {
      const next = !musicEnabled;
      audioEngine.setMusic(next && !muted, musicVolume / 100);
      setMusicEnabled(next);
      persist({ musicEnabled: next });
    },
    onChangeVolume: (volume: number) => {
      audioEngine.setMusic(musicEnabled && !muted, volume / 100);
      setMusicVolume(volume);
      persist({ musicVolume: volume });
    },
  };

  const handleChangeDifficulty = useCallback(
    (next: Difficulty) => {
      audioEngine.playTap(!muted);
      audioEngine.setMusic(!muted && musicEnabled, musicVolume / 100);
      setDifficulty(next);
      persist({ difficulty: next });
    },
    [muted, musicEnabled, musicVolume, persist],
  );

  const handleChangeCompanion = useCallback(
    (next: CompanionId) => {
      audioEngine.playTap(!muted);
      audioEngine.setMusic(!muted && musicEnabled, musicVolume / 100);
      setCompanion(next);
      persist({ companion: next });
    },
    [muted, musicEnabled, musicVolume, persist],
  );

  const handleSelectGame = useCallback(
    (gameId: GameId) => {
      audioEngine.unlock();
      audioEngine.playTap(!muted);
      audioEngine.setMusic(!muted && musicEnabled, musicVolume / 100);
      setActiveGameId(gameId);
      setRestartKey((k) => k + 1);
    },
    [muted, musicEnabled, musicVolume],
  );

  const handleBackToLobby = useCallback(() => {
    audioEngine.stopSpeech();
    audioEngine.playTap(!muted);
    setActiveGameId(null);
  }, [muted]);

  const handleFinishGame = useCallback(
    (starsEarned: number) => {
      if (!activeGameId) return;
      const updated = saveGameStars(activeGameId, starsEarned);
      setStars(updated);
    },
    [activeGameId],
  );

  if (!activeGameId) {
    return (
      <LobbyView
        difficulty={difficulty}
        companion={companion}
        muted={muted}
        musicControl={musicControl}
        stars={stars}
        onSelectGame={handleSelectGame}
        onChangeDifficulty={handleChangeDifficulty}
        onChangeCompanion={handleChangeCompanion}
        onToggleMuted={handleToggleMuted}
      />
    );
  }

  const gameMeta = GAMES_CATALOG.find((g) => g.id === activeGameId)!;
  const viewProps: GameViewProps = {
    difficulty,
    companion,
    muted,
    restartKey,
    onFinishGame: handleFinishGame,
    onBackToLobby: handleBackToLobby,
  };

  return (
    <div className="safe-pad flex min-h-dvh w-full flex-col gap-3 pb-6">
      <GameHeader
        game={gameMeta}
        difficulty={difficulty}
        companion={companion}
        muted={muted}
        musicControl={musicControl}
        onBack={handleBackToLobby}
        onRestart={() => {
          audioEngine.stopSpeech();
          audioEngine.playTap(!muted);
          setRestartKey((k) => k + 1);
        }}
        onToggleDifficulty={handleChangeDifficulty}
        onToggleCompanion={handleChangeCompanion}
        onToggleMuted={handleToggleMuted}
      />

      <main key={`${activeGameId}-${restartKey}-${difficulty}`} className="flex flex-1 flex-col">
        {activeGameId === 'train' && <TrainGameView {...viewProps} />}
        {activeGameId === 'big-fish' && <BigFishGameView {...viewProps} />}
        {activeGameId === 'number-dragon' && <NumberDragonGameView {...viewProps} />}
        {activeGameId === 'card-sort' && <CardSortGameView {...viewProps} />}
        {activeGameId === 'missing-card' && <MissingCardGameView {...viewProps} />}
        {activeGameId === 'number-code' && <NumberCodeGameView {...viewProps} />}
        {activeGameId === 'pattern-find' && <PatternFindGameView {...viewProps} />}
        {activeGameId === 'make-ten' && <MakeTenGameView {...viewProps} />}
        {activeGameId === 'quick-math' && <QuickMathGameView {...viewProps} />}
        {activeGameId === 'eat-small-fish' && <EatSmallFishGameView {...viewProps} />}
        {activeGameId === 'find-joker' && <FindJokerGameView {...viewProps} />}
        {activeGameId === 'multiples' && <MultiplesGameView {...viewProps} />}
        {activeGameId === 'blackjack-21' && <Blackjack21GameView {...viewProps} />}
      </main>
    </div>
  );
}

export default App;
