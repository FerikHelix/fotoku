import React from 'react';
import type { FrameItem } from '../../data/assets';
import { Check, Sparkles } from 'lucide-react';

interface StyleCardProps {
  frame: FrameItem;
  friendlyName: string;
  isSelected: boolean;
  onSelect: () => void;
  disabled?: boolean;
}

export const StyleCard: React.FC<StyleCardProps> = ({
  frame,
  friendlyName,
  isSelected,
  onSelect,
  disabled = false,
}) => {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      className={`group relative flex flex-col items-center p-3.5 sm:p-4 rounded-2xl transition-all duration-200 outline-none text-left select-none min-h-[110px] ${
        isSelected
          ? 'bg-booth-surface border-2 border-pink-500 shadow-[0_0_25px_rgba(236,72,153,0.35)] scale-[1.02] ring-1 ring-pink-500/50'
          : 'bg-booth-surface/80 border border-booth-border/90 hover:border-zinc-500 hover:scale-[1.01] hover:bg-booth-surface'
      } ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer active:scale-95'}`}
    >
      {/* Miniature Visual Preview */}
      <div className="relative w-full aspect-[4/3] rounded-xl bg-zinc-950 border border-zinc-800/90 p-2 flex items-center justify-center overflow-hidden mb-2.5">
        <div
          className={`w-full h-full rounded-md flex items-center justify-center transition-all ${frame.borderPreview}`}
        >
          {frame.src ? (
            <img
              src={frame.src}
              alt={friendlyName}
              className="w-full h-full object-fill pointer-events-none opacity-85 group-hover:opacity-100 transition-opacity"
            />
          ) : (
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
              Clean
            </span>
          )}
        </div>

        {/* Selected Checkmark Badge */}
        {isSelected && (
          <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-pink-500 text-white flex items-center justify-center shadow-lg shadow-pink-500/50 animate-scale-in">
            <Check className="w-4 h-4 stroke-[3]" />
          </div>
        )}
      </div>

      {/* Style Name with Clear Selected State */}
      <div className="w-full flex items-center justify-between">
        <span
          className={`text-xs sm:text-sm font-display font-extrabold uppercase tracking-wide truncate ${
            isSelected ? 'text-pink-400 font-black' : 'text-zinc-300 group-hover:text-white'
          }`}
        >
          {isSelected ? `✓ ${friendlyName}` : friendlyName}
        </span>
        {isSelected && (
          <Sparkles className="w-3.5 h-3.5 text-pink-400 animate-pulse shrink-0 ml-1" />
        )}
      </div>
    </button>
  );
};
