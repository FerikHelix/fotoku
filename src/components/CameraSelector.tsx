import React from 'react';
import type { CameraDeviceInfo, CameraSourceType } from '../lib/camera/CameraSource';
import { Camera, Video, RefreshCw, Power, Sparkles } from 'lucide-react';

interface CameraSelectorProps {
  sourceType: CameraSourceType;
  onSourceTypeChange: (type: CameraSourceType) => void;
  devices: CameraDeviceInfo[];
  selectedDeviceId?: string;
  onDeviceChange: (deviceId: string) => void;
  isStreaming: boolean;
  isLoading: boolean;
  onRestart: () => void;
  onTogglePower: () => void;
}

export const CameraSelector: React.FC<CameraSelectorProps> = ({
  sourceType,
  onSourceTypeChange,
  devices,
  selectedDeviceId,
  onDeviceChange,
  isStreaming,
  isLoading,
  onRestart,
  onTogglePower,
}) => {
  return (
    <div className="bg-booth-surface/90 border border-booth-border/80 rounded-2xl p-4 shadow-xl backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-pink-500/10 text-pink-400 border border-pink-500/20">
            <Camera className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
            Camera Source
          </span>
        </div>

        {/* Live / Standby badge */}
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
              isStreaming
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-zinc-800 border-zinc-700 text-zinc-400'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isStreaming ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500'
              }`}
            />
            {isStreaming ? 'Live' : 'Standby'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Source Type (Webcam vs DSLR architecture) */}
        <div>
          <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
            Interface Type
          </label>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-booth-bg/80 rounded-xl border border-booth-border">
            <button
              type="button"
              onClick={() => onSourceTypeChange('webcam')}
              className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-all ${
                sourceType === 'webcam'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              Webcam
            </button>
            <button
              type="button"
              disabled
              title="DSLR capture support is architected and coming in a future update"
              className="relative flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium text-zinc-500 bg-zinc-900/40 cursor-not-allowed opacity-75"
            >
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>DSLR</span>
              <span className="text-[9px] px-1 py-0.2 bg-amber-500/20 text-amber-300 rounded border border-amber-500/30">
                Soon
              </span>
            </button>
          </div>
        </div>

        {/* Device Dropdown & Hardware Controls */}
        <div>
          <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
            Physical Device
          </label>
          <div className="flex items-center gap-1.5">
            <select
              value={selectedDeviceId || ''}
              onChange={(e) => onDeviceChange(e.target.value)}
              disabled={isLoading || devices.length === 0}
              className="flex-1 bg-booth-bg/90 border border-booth-border text-zinc-200 text-xs rounded-xl px-3 py-2 outline-none focus:border-pink-500 transition-colors disabled:opacity-50"
            >
              {devices.length === 0 ? (
                <option value="">No camera detected</option>
              ) : (
                devices.map((device) => (
                  <option key={device.deviceId} value={device.deviceId}>
                    {device.label}
                  </option>
                ))
              )}
            </select>

            <button
              type="button"
              onClick={onRestart}
              disabled={isLoading}
              title="Restart camera stream"
              className="p-2 rounded-xl bg-booth-bg/90 border border-booth-border text-zinc-300 hover:text-white hover:border-pink-500 transition-all disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onTogglePower}
              disabled={isLoading}
              title={isStreaming ? 'Stop camera' : 'Start camera'}
              className={`p-2 rounded-xl border transition-all ${
                isStreaming
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 hover:bg-rose-500/20'
                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
