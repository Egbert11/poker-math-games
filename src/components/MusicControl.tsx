import { Music, Music2 } from 'lucide-react';

export interface MusicControlProps {
  enabled: boolean;
  volume: number;
  onToggle: () => void;
  onChangeVolume: (volume: number) => void;
}

export function MusicControl({ enabled, volume, onToggle, onChangeVolume }: MusicControlProps) {
  const Icon = enabled ? Music : Music2;
  return (
    <div role="group" aria-label="背景音乐设置" className="inline-flex min-h-[40px] items-center gap-2 rounded-full border-2 border-violet-200 bg-white/95 px-2.5 text-violet-800 shadow-sm">
      <button
        type="button"
        aria-label="背景音乐"
        aria-pressed={enabled}
        onClick={onToggle}
        className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1 text-xs font-black ${enabled ? '' : 'text-slate-500'}`}
      >
        <Icon aria-hidden="true" className="h-4 w-4" />
        <span>音乐{enabled ? '开' : '关'}</span>
      </button>
      {enabled && (
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={volume}
          aria-label="背景音乐音量"
          onChange={(event) => onChangeVolume(event.currentTarget.valueAsNumber)}
          className="h-8 w-14 cursor-pointer accent-violet-600 sm:w-20"
        />
      )}
    </div>
  );
}
