import React from 'react';
import type { BackgroundItem } from '../data/assets';
import { Palette, Check } from 'lucide-react';

interface BackgroundSelectorProps {
  backgrounds: BackgroundItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  disabled?: boolean;
}

export const BackgroundSelector: React.FC<BackgroundSelectorProps> = ({
  backgrounds,
  selectedId,
  onSelect,
  disabled = false,
}) => {
  return (
    <div className="bg-booth-surface/90 border border-booth-border/80 rounded-2xl p-4 shadow-xl backdrop-blur-md">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 border border-purple-500/20">
            <Palette className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Background Backdrop
          </span>
        </div>
        <span className="text-[11px] text-zinc-500 font-mono">
          {backgrounds.find((b) => b.id === selectedId)?.name || 'Default'}
        </span>
      </div>

      <div className="grid grid-cols-5 gap-2.5">
        {backgrounds.map((bg) => {
          const isSelected = bg.id === selectedId;
          return (
            <button
              key={bg.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(bg.id)}
              className={`group relative flex flex-col items-center gap-1.5 p-1 rounded-xl transition-all outline-none ${
                isSelected
                  ? 'ring-2 ring-pink-500 ring-offset-2 ring-offset-booth-bg scale-[1.02]'
                  : 'hover:scale-105 opacity-75 hover:opacity-100'
              } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
            >
              {/* Background Thumbnail Preview Box */}
              <div
                className="w-full aspect-[4/3] rounded-lg border border-white/10 shadow-inner flex items-center justify-center relative overflow-hidden transition-transform"
                style={{
                  background: bg.previewGradient || '#1d2030',
                }}
              >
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
                {bg.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
