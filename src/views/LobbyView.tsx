import { ArrowLeft, Sparkles, Star, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { CompanionAvatar } from '../components/CompanionBar';
import { GamePreviewIllust } from '../components/GamePreviewIllust';
import { MusicControl, type MusicControlProps } from '../components/MusicControl';
import { COMPANIONS, GAMES_CATALOG } from '../data/gamesCatalog';
import { resolvePlaygroundUrl } from '../lib/portal';
import type { CompanionId, Difficulty, GameCategory, GameId, StarsProgress } from '../types/poker';

interface LobbyViewProps {
  difficulty: Difficulty;
  companion: CompanionId;
  muted: boolean;
  musicControl: MusicControlProps;
  stars: StarsProgress;
  onSelectGame: (gameId: GameId) => void;
  onChangeDifficulty: (next: Difficulty) => void;
  onChangeCompanion: (next: CompanionId) => void;
  onToggleMuted: () => void;
}

type FilterTab = 'all' | GameCategory;

const TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: '🌟 全部游戏 (13)' },
  { id: 'sense', label: '🔢 数感启蒙 (4)' },
  { id: 'memory', label: '👀 观察记忆 (4)' },
  { id: 'math', label: '🧮 运算挑战 (5)' },
];

export function LobbyView({
  difficulty,
  companion,
  muted,
  musicControl,
  stars,
  onSelectGame,
  onChangeDifficulty,
  onChangeCompanion,
  onToggleMuted,
}: LobbyViewProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');

  const totalStars = Object.values(stars).reduce((sum, n) => sum + (n ?? 0), 0);
  const filteredGames =
    activeTab === 'all'
      ? GAMES_CATALOG
      : GAMES_CATALOG.filter((g) => g.category === activeTab);

  const partner = COMPANIONS[companion];

  return (
    <div className="safe-pad mx-auto flex min-h-dvh w-full max-w-6xl flex-col gap-4 pb-8">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2.5">
        <a
          target="_top" href={resolvePlaygroundUrl() + '?zone=' + ('play')}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 border-b-4 border-sky-300 border-b-sky-400 bg-white/95 px-4 py-1.5 text-sm font-black text-sky-800 shadow-sm transition-all hover:bg-sky-50 active:translate-y-0.5 active:border-b-2"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>返回游戏乐园</span>
        </a>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border-2 border-amber-300 bg-amber-50 px-3.5 text-sm font-black text-amber-800 shadow-xs">
            <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
            <span>{totalStars} 颗小星星</span>
          </div>

          <MusicControl {...musicControl} />
          <button
            type="button"
            onClick={onToggleMuted}
            aria-pressed={!muted}
            aria-label={muted ? '开启声音和语音' : '一键静音'}
            className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border-2 border-b-4 px-4 py-1.5 text-sm font-black shadow-sm transition-all active:translate-y-0.5 active:border-b-2 ${
              muted
                ? 'border-slate-300 border-b-slate-400 bg-white/90 text-slate-500'
                : 'border-amber-300 border-b-amber-400 bg-amber-100 text-amber-900 hover:bg-amber-200'
            }`}
          >
            {muted ? (
              <>
                <VolumeX className="h-5 w-5" aria-hidden="true" />
                <span>已静音</span>
              </>
            ) : (
              <>
                <Volume2 className="h-5 w-5 text-amber-600" aria-hidden="true" />
                <span>声音开</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="rounded-3xl border-4 border-white/90 bg-gradient-to-br from-amber-50/95 via-white/95 to-sky-50/95 p-4 shadow-md sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-center gap-3.5">
            <div className="animate-gentle-bob flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl border-2 border-amber-200 bg-amber-100/80 p-1 shadow-inner sm:h-20 sm:w-20">
              <CompanionAvatar companion={companion} mood="happy" className="h-full w-full" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-0.5 text-xs font-black text-orange-800">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>3岁+ 男宝宝 · 宝宝 vs 电脑伙伴</span>
              </div>
              <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-800 sm:text-3xl">
                扑克牌数感乐园
              </h1>
              <p className="mt-0.5 text-sm font-bold text-slate-600">
                {partner.greeting}
              </p>
            </div>
          </div>

          {/* Global Difficulty & Partner Switcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="全局难度"
              className="inline-flex rounded-2xl border-2 border-emerald-200 bg-white p-1 shadow-xs"
            >
              <button
                type="button"
                onClick={() => onChangeDifficulty('gentle')}
                className={`min-h-[40px] cursor-pointer rounded-xl px-3 text-xs font-black transition-all sm:text-sm ${
                  difficulty === 'gentle'
                    ? 'bg-emerald-500 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                🌱 温柔陪伴
              </button>
              <button
                type="button"
                onClick={() => onChangeDifficulty('challenge')}
                className={`min-h-[40px] cursor-pointer rounded-xl px-3 text-xs font-black transition-all sm:text-sm ${
                  difficulty === 'challenge'
                    ? 'bg-orange-500 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                🔥 普通挑战
              </button>
            </div>

            <div
              role="group"
              aria-label="电脑伙伴选择"
              className="inline-flex rounded-2xl border-2 border-amber-200 bg-white p-1 shadow-xs"
            >
              <button
                type="button"
                onClick={() => onChangeCompanion('dino')}
                className={`min-h-[40px] cursor-pointer rounded-xl px-3 text-xs font-black transition-all sm:text-sm ${
                  companion === 'dino'
                    ? 'bg-amber-400 text-amber-950 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                🦖 波波
              </button>
              <button
                type="button"
                onClick={() => onChangeCompanion('bear')}
                className={`min-h-[40px] cursor-pointer rounded-xl px-3 text-xs font-black transition-all sm:text-sm ${
                  companion === 'bear'
                    ? 'bg-amber-400 text-amber-950 shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                🐻 贝贝
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Category Filter Tabs */}
      <nav aria-label="游戏分类" className="flex flex-wrap gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[44px] cursor-pointer rounded-full border-2 border-b-4 px-4 py-2 text-sm font-black transition-all active:translate-y-0.5 active:border-b-2 ${
              activeTab === tab.id
                ? 'border-sky-500 border-b-sky-600 bg-sky-500 text-white shadow-sm'
                : 'border-white border-b-slate-200 bg-white/90 text-slate-700 hover:bg-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* 13 Games Grid */}
      <main className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredGames.map((game) => {
          const earned = stars[game.id] ?? 0;
          return (
            <button
              key={game.id}
              type="button"
              onClick={() => onSelectGame(game.id)}
              className={`group flex cursor-pointer flex-col justify-between rounded-3xl border-2 border-b-4 ${game.accentBorder} bg-gradient-to-br ${game.accentBg} p-4 text-left shadow-sm transition-all hover:-translate-y-1 hover:shadow-md active:translate-y-0.5 active:border-b-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-sky-400`}
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-black ${game.badgeColor}`}>
                    {game.order}. {game.categoryLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-black text-amber-700">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
                    <span>{earned}</span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-xl font-black text-slate-800">{game.title}</h2>
                    <p className="mt-1 text-xs font-bold leading-relaxed text-slate-600">
                      {game.subtitle}
                    </p>
                  </div>
                  <div className="shrink-0 rounded-2xl bg-white/80 p-1.5 shadow-xs transition-transform group-hover:scale-105">
                    <GamePreviewIllust gameId={game.id} />
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-white/70 pt-2.5">
                <span className="text-xs font-extrabold text-slate-600">{game.skillTag}</span>
                <span className="rounded-full bg-white px-3.5 py-1 text-xs font-black text-sky-700 shadow-xs group-hover:bg-sky-500 group-hover:text-white">
                  开始玩 →
                </span>
              </div>
            </button>
          );
        })}
      </main>
    </div>
  );
}
