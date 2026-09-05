import React from 'react';
import { photoStyles, frames } from '../../data/assets';
import { Sparkles, Check } from 'lucide-react';

interface StyleSelectorProps {
  selectedStyleId: string;
  onSelectStyle: (id: string) => void;
  disabled?: boolean;
}

export const StyleSelector: React.FC<StyleSelectorProps> = ({
  selectedStyleId,
  onSelectStyle,
  disabled = false,
}) => {
  return (
    <div className="flex flex-col h-full">
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-4 h-4 text-pink-400" />
          <h3 className="text-xs font-mono font-bold tracking-widest uppercase text-pink-400">
            CHOOSE YOUR STYLE
          </h3>
        </div>
        <p className="text-sm font-semibold text-white">
          Tap a template for your photo
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 overflow-y-auto pr-1 flex-1 max-h-[360px] custom-scrollbar">
        {photoStyles.map((style) => {
          const frame = frames.find((f) => f.id === style.frameId);
          const isSelected = style.id === selectedStyleId;

          return (
            <button
              key={style.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectStyle(style.id)}
              className={`group relative flex flex-col items-center p-3 rounded-2xl transition-all duration-200 outline-none text-left select-none ${
                isSelected
                  ? 'bg-booth-surface border-2 border-pink-500 shadow-[0_0_20px_rgba(236,72,153,0.35)] scale-[1.02] ring-1 ring-pink-500/50'
                  : 'bg-booth-surface/80 border border-booth-border/90 hover:border-zinc-500 hover:scale-[1.01] hover:bg-booth-surface'
              } ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer active:scale-95'}`}
            >
              {/* Miniature Visual Preview */}
              <div className="relative w-full aspect-[4/3] rounded-xl bg-zinc-950 border border-zinc-800/90 p-1.5 flex items-center justify-center overflow-hidden mb-2">
                <div
                  className={`w-full h-full rounded-md flex items-center justify-center transition-all ${
                    style.borderPreview || frame?.borderPreview || 'border border-zinc-800'
                  }`}
                >
                  {frame?.src ? (
                    <img
                      src={frame.src}
                      alt={style.name}
                      className="w-full h-full object-fill pointer-events-none opacity-85 group-hover:opacity-100 transition-opacity"
                    />
                  ) : (
                    <span className="text-[9px] font-mono uppercase tracking-widest text-zinc-500">
                      {style.filter.toUpperCase()}
                    </span>
                  )}
                </div>

                {/* Badge if present */}
                {style.badge && (
                  <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider bg-pink-500/80 text-white backdrop-blur-xs">
                    {style.badge}
                  </span>
                )}

                {/* Selected Checkmark Badge */}
                {isSelected && (
                  <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-pink-500 text-white flex items-center justify-center shadow-md animate-scale-in">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                )}
              </div>

              {/* Style Name */}
              <div className="w-full flex items-center justify-between">
                <span
                  className={`text-xs font-display font-extrabold uppercase tracking-wide truncate ${
                    isSelected ? 'text-pink-400 font-black' : 'text-zinc-300 group-hover:text-white'
                  }`}
                >
                  {style.name}
                </span>
                {style.filter !== 'original' && (
                  <span className="text-[9px] font-mono text-zinc-500 uppercase shrink-0 ml-1">
                    {style.filter}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

