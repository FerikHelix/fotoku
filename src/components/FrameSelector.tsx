import React from 'react';
import type { FrameItem } from '../data/assets';
import { Frame, Check, Ban } from 'lucide-react';

interface FrameSelectorProps {
  frames: FrameItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  disabled?: boolean;
}

export const FrameSelector: React.FC<FrameSelectorProps> = ({
  frames,
  selectedId,
  onSelect,
  disabled = false,
}) => {
  return (
    <div className="bg-booth-surface/90 border border-booth-border/80 rounded-2xl p-4 shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-pink-500/10 text-pink-400 border border-pink-500/20">
            <Frame className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Photo Frame
          </span>
        </div>
        <span className="text-[11px] text-zinc-500 font-mono">
          {frames.find((f) => f.id === selectedId)?.name || 'None'}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2.5">
        {frames.map((frame) => {
          const isSelected = frame.id === selectedId;
          return (
            <button
              key={frame.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(frame.id)}
              className={`group relative flex flex-col items-center gap-1.5 p-1 rounded-xl transition-all outline-none ${
                isSelected
                  ? 'ring-2 ring-pink-500 ring-offset-2 ring-offset-booth-bg scale-[1.02]'
                  : 'hover:scale-105 opacity-75 hover:opacity-100'
              } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
            >
              {/* Frame Box Miniature */}
              <div className="w-full aspect-[4/3] rounded-lg bg-zinc-900/90 border border-zinc-800 p-1.5 flex items-center justify-center relative overflow-hidden">
                <div
                  className={`w-full h-full rounded flex items-center justify-center ${frame.borderPreview}`}
                >
                  {frame.id === 'frame-none' ? (
                    <Ban className="w-3.5 h-3.5 text-zinc-600" />
                  ) : (
                    <span className="text-[8px] font-mono text-zinc-500 uppercase tracking-tighter">
                      {frame.category}
                    </span>
                  )}
                </div>

                {isSelected && (
                  <div className="absolute inset-0 bg-pink-500/20 backdrop-blur-[1px] flex items-center justify-center">
                    <div className="w-5 h-5 rounded-full bg-pink-500 text-white flex items-center justify-center shadow-lg">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                  </div>
                )}
              </div>

              {/* Title */}
              <span
                className={`text-[11px] font-medium tracking-tight truncate w-full text-center ${
                  isSelected ? 'text-pink-400 font-semibold' : 'text-zinc-400'
                }`}
              >
                {frame.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
