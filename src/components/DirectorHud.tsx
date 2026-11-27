import React from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Film,
  Orbit,
  Pause,
  Play,
  Square,
  Subtitles,
} from 'lucide-react';
import { SHOTS, SONG_DURATION, type LyricCue, type ShotCue } from '../data/timeline';
import type { RainOverride } from '../three/MusicVideoEngine';

interface DirectorHudProps {
  ready: boolean;
  prepProgress: number;
  prepStatus: string;
  loadError: string | null;
  contextLost: boolean;
  hasStarted: boolean;
  isPlaying: boolean;
  currentTime: number;
  currentShot: ShotCue;
  currentLyric: LyricCue | null;
  dockCollapsed: boolean;
  showSubtitles: boolean;
  freeOrbit: boolean;
  rainOverride: RainOverride;
  isRecording: boolean;
  recordingSeconds: number;
  captureMessage: string | null;
  onStartPlayback: () => void;
  onEnterStudioPaused: () => void;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onSelectShot: (shot: ShotCue) => void;
  onToggleDock: () => void;
  onToggleSubtitles: () => void;
  onToggleFreeOrbit: () => void;
  onCycleRain: () => void;
  onToggleRecord: () => void;
  onRetryLoad: () => void;
}

function formatTime(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const DirectorHud: React.FC<DirectorHudProps> = ({
  ready,
  prepProgress,
  prepStatus,
  loadError,
  contextLost,
  hasStarted,
  isPlaying,
  currentTime,
  currentShot,
  currentLyric,
  dockCollapsed,
  showSubtitles,
  freeOrbit,
  rainOverride,
  isRecording,
  recordingSeconds,
  captureMessage,
  onStartPlayback,
  onEnterStudioPaused,
  onTogglePlay,
  onSeek,
  onSelectShot,
  onToggleDock,
  onToggleSubtitles,
  onToggleFreeOrbit,
  onCycleRain,
  onToggleRecord,
  onRetryLoad,
}) => {
  const progressPct = Math.min(100, Math.max(0, (currentTime / SONG_DURATION) * 100));
  const showOutroCard = hasStarted && currentTime >= 352.0;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Top Minimal Editorial Title & Active Shot Slate (Unboxed Metadata) */}
      <header className="flex items-start justify-between px-6 pt-5">
        <div className="pointer-events-auto flex flex-col gap-1">
          <h1 className="font-display-cinema text-lg font-semibold tracking-wide text-slate-100 sm:text-xl">
            이름으로 불러줘 · Skin and Bone and Name
          </h1>
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-mono-nums text-amber-300">{currentShot.id}</span>
            <span aria-hidden="true">·</span>
            <span>{currentShot.label}</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-400">{currentShot.section}</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-400">
              {currentShot.dress === 'white' ? 'White Dress' : 'Black Dress'}
            </span>
          </div>
        </div>

        {captureMessage && (
          <div className="pointer-events-auto rounded-md border border-white/15 bg-[#0c0e14]/95 px-3 py-1.5 text-xs text-slate-200">
            {captureMessage}
          </div>
        )}
      </header>

      {/* Preload / Entry Slate */}
      {!hasStarted && (
        <div className="pointer-events-auto fixed inset-0 z-20 flex items-center justify-center bg-[#08090d]/85 px-6">
          <div className="w-full max-w-md rounded-xl border border-white/12 bg-[#0e1017] p-7 text-center shadow-2xl">
            <p className="text-xs tracking-widest text-amber-300/90">
              THREE.JS MUSIC VIDEO
            </p>
            <h2 className="font-kr-cinema mt-2 text-2xl font-semibold text-white sm:text-3xl">
              이름으로 불러줘
            </h2>
            <p className="font-display-cinema mt-1 text-lg italic text-slate-300">
              Skin and Bone and Name
            </p>
            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-400">
              <span>{SHOTS.length} Shots</span>
              <span aria-hidden="true">·</span>
              <span>7 Sets</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-nums">05:56</span>
            </div>

            {loadError ? (
              <div className="mt-6 space-y-3">
                <p className="text-xs text-rose-300">{loadError}</p>
                <button
                  type="button"
                  onClick={onRetryLoad}
                  className="w-full rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400"
                >
                  Retry Asset Load
                </button>
              </div>
            ) : !ready ? (
              <div className="mt-6 space-y-2.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-amber-400 transition-all duration-200"
                    style={{ width: `${Math.round(prepProgress * 100)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span className="truncate pr-3">{prepStatus}</span>
                  <span className="font-mono-nums text-amber-300">
                    {Math.round(prepProgress * 100)}%
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={onStartPlayback}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-300 whitespace-nowrap shrink-0"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Play Music Video</span>
                </button>
                <button
                  type="button"
                  onClick={onEnterStudioPaused}
                  className="rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                >
                  Director Preview
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* WebGL Context Lost Notice */}
      {contextLost && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#08090d]/95">
          <div className="rounded-lg border border-white/15 bg-[#11131b] px-6 py-4 text-center">
            <p className="text-sm font-medium text-white">Graphics context paused</p>
            <p className="mt-1 text-xs text-slate-400">
              Restoring WebGL stage automatically...
            </p>
          </div>
        </div>
      )}

      {/* Lower Region: Synced Lyrics + Collapsible Bottom Director Dock */}
      <div className="relative flex flex-col items-center pb-4">
        {/* Bottom Gradient Scrim for WCAG Contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/80 via-black/35 to-transparent"
        />

        {/* Final Title Card Fade */}
        {showOutroCard && (
          <div className="relative z-10 mb-5 text-center transition-opacity duration-700">
            <p className="font-kr-cinema text-2xl font-semibold tracking-wide text-amber-200 sm:text-3xl">
              이름으로 불러줘
            </p>
            <p className="font-display-cinema mt-1 text-base italic tracking-wider text-slate-200">
              Skin and Bone and Name
            </p>
          </div>
        )}

        {/* Synced Original Mixed Korean / English Lyric Subtitles */}
        {hasStarted && showSubtitles && currentLyric && !showOutroCard && (
          <div
            className={`relative z-10 mx-auto max-w-3xl px-6 text-center transition-transform duration-200 ${
              dockCollapsed ? 'mb-8' : 'mb-3'
            }`}
          >
            <p className="font-kr-cinema text-lg font-medium leading-snug tracking-wide text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-2xl">
              {currentLyric.text}
            </p>
          </div>
        )}

        {/* Dock Collapse / Expand Handle */}
        {hasStarted && (
          <div className="pointer-events-auto relative z-10 flex flex-col items-center">
            <button
              type="button"
              onClick={onToggleDock}
              title="Toggle Director Controls (H)"
              className="flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/12 bg-[#0c0e14]/92 px-3 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:text-white whitespace-nowrap shrink-0"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  <span>Show Controls (H)</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  <span>Hide Controls (H)</span>
                </>
              )}
            </button>

            {/* Unified Bottom Director Dock (No backdrop-filter over WebGL) */}
            <div
              className={`w-[94vw] max-w-[940px] overflow-hidden rounded-xl border border-white/12 bg-[#0c0e14]/92 transition-all duration-200 ${
                dockCollapsed
                  ? 'max-h-0 border-transparent opacity-0 pointer-events-none'
                  : 'max-h-40 px-4 py-2.5 opacity-100'
              }`}
            >
              {/* Primary Transport & Tools Row */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-400 text-slate-950 transition-colors hover:bg-amber-300 shrink-0"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 fill-current translate-x-0.5" />
                  )}
                </button>

                <span className="font-mono-nums text-xs text-slate-200 whitespace-nowrap shrink-0">
                  {formatTime(currentTime)} / {formatTime(SONG_DURATION)}
                </span>

                {/* Interactive Timeline Scrubber */}
                <div className="relative flex flex-1 items-center min-w-[140px]">
                  <input
                    type="range"
                    min={0}
                    max={SONG_DURATION}
                    step={0.1}
                    value={currentTime}
                    onChange={(e) => onSeek(parseFloat(e.target.value))}
                    aria-label="Timeline scrubber"
                    className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-amber-400"
                    style={{
                      background: `linear-gradient(to right, #fbbf24 ${progressPct}%, rgba(255,255,255,0.16) ${progressPct}%)`,
                    }}
                  />
                </div>

                {/* Secondary Action Buttons */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={onToggleFreeOrbit}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      freeOrbit
                        ? 'border-amber-400/60 bg-amber-400/15 text-amber-200'
                        : 'border-white/12 bg-white/5 text-slate-300 hover:text-white'
                    }`}
                  >
                    {freeOrbit ? <Orbit className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
                    <span>{freeOrbit ? 'Free Orbit' : 'Director Cam'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onCycleRain}
                    title="Cycle Rain (R): Auto / Pour / Clear"
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      rainOverride === 'pour'
                        ? 'border-sky-400/60 bg-sky-400/15 text-sky-200'
                        : rainOverride === 'off'
                          ? 'border-white/12 bg-white/5 text-slate-400 hover:text-white'
                          : 'border-white/20 bg-white/8 text-slate-200 hover:text-white'
                    }`}
                  >
                    <CloudRain className="h-3.5 w-3.5" />
                    <span>
                      {rainOverride === 'pour' ? 'Rain: On' : rainOverride === 'off' ? 'Rain: Off' : 'Rain'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleSubtitles}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      showSubtitles
                        ? 'border-white/25 bg-white/12 text-white'
                        : 'border-white/12 bg-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Subtitles className="h-3.5 w-3.5" />
                    <span>Lyrics</span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleRecord}
                    className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isRecording
                        ? 'border-rose-400/70 bg-rose-500/20 text-rose-200'
                        : 'border-white/12 bg-white/5 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" />
                        <span className="font-mono-nums">
                          Stop ({formatTime(recordingSeconds)})
                        </span>
                      </>
                    ) : (
                      <>
                        <Film className="h-3.5 w-3.5" />
                        <span>Record WebM</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Compact 13-Shot Selector Rail */}
              <div className="no-scrollbar mt-2 flex items-center gap-1 overflow-x-auto pt-1 border-t border-white/8">
                {SHOTS.map((shot) => {
                  const active = shot.id === currentShot.id;
                  return (
                    <button
                      key={shot.id}
                      type="button"
                      onClick={() => onSelectShot(shot)}
                      title={`${shot.id}: ${shot.label} (${shot.section})`}
                      className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-amber-400 text-slate-950 font-semibold'
                          : 'bg-white/5 text-slate-300 hover:bg-white/12 hover:text-white'
                      }`}
                    >
                      <span className="font-mono-nums">{shot.id}</span>
                      <span className="hidden sm:inline">{shot.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
