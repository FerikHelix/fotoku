import React, { useState } from 'react';
import { User, ArrowRight, Sparkles } from 'lucide-react';

interface BoothWelcomeScreenProps {
  onContinue: (name: string) => void;
  onCancel?: () => void;
}

export const BoothWelcomeScreen: React.FC<BoothWelcomeScreenProps> = ({
  onContinue,
}) => {
  const [name, setName] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onContinue(name.trim() || 'Guest');
  };

  return (
    <div className="w-full max-w-xl mx-auto my-auto py-10 px-4 animate-scale-in flex flex-col items-center text-center">
      <div className="p-8 md:p-12 rounded-3xl bg-booth-surface/95 border border-booth-border/90 shadow-2xl backdrop-blur-md w-full">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-pink-500/20 text-pink-300 font-bold text-xs uppercase tracking-wider border border-pink-500/30 mb-5">
          <Sparkles className="w-4 h-4 text-pink-400" />
          <span>Quick Setup</span>
        </div>

        <h2 className="text-3xl md:text-5xl font-display font-black text-white tracking-tight mb-2">
          WELCOME TO FOTOKU
        </h2>
        <p className="text-sm md:text-base text-zinc-400 mb-8">
          Take a photo. Make it yours.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6 text-left max-w-md mx-auto">
          <div>
            <label className="block text-xs md:text-sm font-mono font-bold uppercase tracking-wider text-zinc-300 mb-2">
              What's your name? (Optional)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-zinc-400">
                <User className="w-5 h-5" />
              </div>
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Guest"
                maxLength={30}
                className="w-full pl-12 pr-4 py-4 bg-booth-bg border-2 border-booth-border rounded-2xl text-base md:text-lg font-semibold text-white placeholder-zinc-500 outline-none focus:border-pink-500 focus:ring-2 focus:ring-pink-500/30 transition-all"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-4 md:py-5 px-8 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-pink-600 hover:from-pink-600 hover:to-rose-600 text-white font-display font-black text-lg md:text-xl tracking-wide shadow-xl shadow-pink-500/30 flex items-center justify-center gap-3 transition-all active:scale-98 cursor-pointer border border-pink-400/40"
          >
            <span>CONTINUE</span>
            <ArrowRight className="w-6 h-6" />
          </button>

          <p className="text-center text-xs text-zinc-500 font-mono">
            Press <span className="text-pink-400 font-bold">Enter</span> or tap Continue
          </p>
        </form>
      </div>
    </div>
  );
};
