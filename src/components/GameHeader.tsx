import { ArrowLeft, HelpCircle, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import type { CompanionId, Difficulty, GameMeta } from '../types/poker';
import { MusicControl, type MusicControlProps } from './MusicControl';

interface GameHeaderProps {
  game: GameMeta;
  difficulty: Difficulty;
  companion: CompanionId;
  muted: boolean;
  musicControl: MusicControlProps;
  onBack: () => void;
  onRestart: () => void;
  onToggleDifficulty: (next: Difficulty) => void;
  onToggleCompanion: (next: CompanionId) => void;
  onToggleMuted: () => void;
}

export function GameHeader({
  game,
  difficulty,
  companion,
  muted,
  musicControl,
  onBack,
  onRestart,
  onToggleDifficulty,
  onToggleCompanion,
  onToggleMuted,
}: GameHeaderProps) {
  const [showHelp, setShowHelp] = useState(false);

  return (
    <>
      <header className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2">
        {/* Left: Back + Title */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="返回游戏大厅"
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border-2 border-b-4 border-sky-300 border-b-sky-400 bg-white/95 px-3.5 py-1.5 text-sm font-black text-sky-800 shadow-sm transition-all active:translate-y-0.5 active:border-b-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>大厅</span>
          </button>

          <div className="flex items-center gap-1.5 rounded-full border-2 border-white/80 bg-white/85 px-3.5 py-1.5 shadow-sm">
            <span className="text-base font-black text-slate-800 sm:text-lg">{game.title}</span>
            <button
              type="button"
              onClick={() => setShowHelp(true)}
              aria-label="查看玩法说明"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-amber-100 text-amber-700 hover:bg-amber-200"
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right: Difficulty + Companion + Restart + Mute */}
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {/* Difficulty pill */}
          <div
            role="group"
            aria-label="难度选择"
            className="inline-flex rounded-full border-2 border-amber-200 bg-white/90 p-0.5 shadow-sm"
          >
            <button
              type="button"
              onClick={() => onToggleDifficulty('gentle')}
              className={`min-h-[36px] cursor-pointer rounded-full px-2.5 text-xs font-black transition-all ${
                difficulty === 'gentle'
                  ? 'bg-emerald-500 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              🌱 温柔陪伴
            </button>
            <button
              type="button"
              onClick={() => onToggleDifficulty('challenge')}
              className={`min-h-[36px] cursor-pointer rounded-full px-2.5 text-xs font-black transition-all ${
                difficulty === 'challenge'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              🔥 普通挑战
            </button>
          </div>

          {/* Partner toggle */}
          <button
            type="button"
            onClick={() => onToggleCompanion(companion === 'dino' ? 'bear' : 'dino')}
            aria-label="切换电脑伙伴"
            title="点击切换电脑伙伴"
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-full border-2 border-b-4 border-amber-300 border-b-amber-400 bg-amber-50 px-3 text-xs font-black text-amber-900 shadow-sm active:translate-y-0.5 active:border-b-2"
          >
            <span aria-hidden="true">{companion === 'dino' ? '🦖' : '🐻'}</span>
            <span className="hidden sm:inline">{companion === 'dino' ? '波波' : '贝贝'}</span>
          </button>

          {/* Restart */}
          <button
            type="button"
            onClick={onRestart}
            aria-label="重新开始本局"
            className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center gap-1 rounded-full border-2 border-b-4 border-slate-300 border-b-slate-400 bg-white px-2.5 text-xs font-black text-slate-700 shadow-sm active:translate-y-0.5 active:border-b-2"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">重玩</span>
          </button>

          <MusicControl {...musicControl} />
          <button
            type="button"
            onClick={onToggleMuted}
            aria-pressed={!muted}
            aria-label={muted ? '开启声音和语音' : '一键静音'}
            className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-full border-2 border-b-4 px-3 text-xs font-black shadow-sm active:translate-y-0.5 active:border-b-2 ${
              muted
                ? 'border-slate-300 border-b-slate-400 bg-white/90 text-slate-500'
                : 'border-amber-300 border-b-amber-400 bg-amber-100 text-amber-900'
            }`}
          >
            {muted ? (
              <>
                <VolumeX className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">已静音</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-amber-600" aria-hidden="true" />
                <span className="hidden sm:inline">声音开</span>
              </>
            )}
          </button>
        </div>
      </header>

      {showHelp ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${game.title} 玩法说明`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
          onClick={() => setShowHelp(false)}
        >
          <div
            className="animate-card-pop w-full max-w-md rounded-3xl border-4 border-amber-300 bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xl font-black text-slate-800">{game.title} · 怎么玩？</h2>
              <span className={`rounded-full px-3 py-1 text-xs font-black ${game.badgeColor}`}>
                {game.categoryLabel}
              </span>
            </div>
            <p className="mb-3 rounded-2xl bg-emerald-50 px-3.5 py-2 text-sm font-bold text-emerald-800">
              🌱 贴心提示：{game.gentleTip}
            </p>
            <ol className="mb-5 space-y-2.5 text-sm font-bold text-slate-700">
              {game.ruleSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400 text-xs font-black text-amber-950">
                    {i + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="w-full cursor-pointer rounded-2xl border-2 border-b-4 border-sky-500 border-b-sky-600 bg-sky-500 py-3 text-base font-black text-white active:translate-y-0.5 active:border-b-2"
            >
              知道啦，继续玩！
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
