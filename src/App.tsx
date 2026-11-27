import { useCallback, useEffect, useRef, useState } from 'react';
import { DirectorHud } from './components/DirectorHud';
import { getLyricAtTime, getShotAtTime, SONG_DURATION, type ShotCue } from './data/timeline';
import { MusicVideoEngine, type RainOverride } from './three/MusicVideoEngine';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MusicVideoEngine | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const freqDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

  // Recorder Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);

  // UI & Playback State
  const [serverReady, setServerReady] = useState(false);
  const [threeReady, setThreeReady] = useState(false);
  const [prepProgress, setPrepProgress] = useState(0);
  const [prepStatus, setPrepStatus] = useState('Preparing repository assets');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [freeOrbit, setFreeOrbit] = useState(false);
  const [rainOverride, setRainOverride] = useState<RainOverride>('auto');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [captureMessage, setCaptureMessage] = useState<string | null>(null);

  const startServerPreparation = useCallback(async () => {
    setLoadError(null);
    setPrepStatus('Connecting to asset cache');
    try {
      await fetch('/api/assets/prepare', { method: 'POST' });
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to reach asset server');
    }
  }, []);

  // Poll server asset preparation until MP3, reference art, base rigs, and clips are cached
  useEffect(() => {
    let cancelled = false;
    let pollTimer = 0;

    void startServerPreparation();

    const poll = async () => {
      try {
        const res = await fetch('/api/assets/status');
        if (!res.ok) throw new Error(`Asset status HTTP ${res.status}`);
        const data = (await res.json()) as {
          ready: boolean;
          error: string | null;
          currentTask: string;
          progress: number;
        };
        if (cancelled) return;

        if (data.error) {
          setLoadError(data.error);
          return;
        }
        setPrepStatus(data.currentTask);
        // Server cache occupies first 45% of progress bar; Three.js rig + clip load occupies 45%–100%
        setPrepProgress(data.progress * 0.45);
        if (data.ready) {
          setServerReady(true);
          return;
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed checking asset status');
          return;
        }
      }
      if (!cancelled) {
        pollTimer = window.setTimeout(poll, 450);
      }
    };

    pollTimer = window.setTimeout(poll, 200);
    return () => {
      cancelled = true;
      clearTimeout(pollTimer);
    };
  }, [startServerPreparation]);

  // Mount Three.js WebGL Engine once in isolated ref container
  useEffect(() => {
    if (!serverReady || !canvasMountRef.current || engineRef.current) return;

    try {
      const engine = new MusicVideoEngine(canvasMountRef.current, {
        onLoadProgress: (status, p) => {
          setPrepStatus(status);
          setPrepProgress(0.45 + p * 0.55);
        },
        onReady: () => {
          setThreeReady(true);
        },
        onError: (msg) => {
          setLoadError(msg);
        },
        onContextLost: (lost) => {
          setContextLost(lost);
        },
      });
      engineRef.current = engine;
      void engine.loadAssets();

      return () => {
        engine.dispose();
        engineRef.current = null;
      };
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to initialize 3D WebGL context');
      return undefined;
    }
  }, [serverReady]);

  const handleRetryLoad = useCallback(() => {
    setLoadError(null);
    if (serverReady && engineRef.current) {
      void engineRef.current.loadAssets();
    } else {
      void startServerPreparation();
    }
  }, [serverReady, startServerPreparation]);

  // Initialize Web Audio graph lazily on first user gesture
  const ensureAudioGraph = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      const source = ctx.createMediaElementSource(audio);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      const dest = ctx.createMediaStreamDestination();

      source.connect(analyser);
      analyser.connect(ctx.destination);
      analyser.connect(dest);

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      audioDestRef.current = dest;
      freqDataRef.current = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    }

    if (audioCtxRef.current.state === 'suspended') {
      await audioCtxRef.current.resume();
    }
  }, []);

  // Synchronize audio clock & energy into Three.js engine
  useEffect(() => {
    let rafId = 0;
    const syncTick = () => {
      const audio = audioRef.current;
      const engine = engineRef.current;
      if (audio && engine) {
        const t = audio.currentTime || 0;
        let energy = 0;
        if (analyserRef.current && freqDataRef.current && !audio.paused) {
          analyserRef.current.getByteFrequencyData(freqDataRef.current);
          let sum = 0;
          const bins = Math.min(16, freqDataRef.current.length);
          for (let i = 0; i < bins; i++) sum += freqDataRef.current[i];
          energy = sum / (bins * 255);
        }
        engine.syncState({
          time: t,
          isPlaying: !audio.paused && !audio.ended,
          freeOrbit,
          audioEnergy: energy,
          rainOverride,
        });
        setCurrentTime(t);
        setIsPlaying(!audio.paused && !audio.ended);
      }
      rafId = requestAnimationFrame(syncTick);
    };
    rafId = requestAnimationFrame(syncTick);
    return () => cancelAnimationFrame(rafId);
  }, [freeOrbit, rainOverride]);

  const handleStartPlayback = useCallback(async () => {
    setHasStarted(true);
    await ensureAudioGraph();
    if (audioRef.current) {
      try {
        await audioRef.current.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    }
  }, [ensureAudioGraph]);

  const handleEnterStudioPaused = useCallback(async () => {
    setHasStarted(true);
    await ensureAudioGraph();
    setIsPlaying(false);
  }, [ensureAudioGraph]);

  const handleTogglePlay = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    await ensureAudioGraph();
    if (audio.paused) {
      if (audio.currentTime >= SONG_DURATION - 0.1) {
        audio.currentTime = 0;
      }
      await audio.play();
      setIsPlaying(true);
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [ensureAudioGraph]);

  const handleSeek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = time;
    }
    setCurrentTime(time);
    engineRef.current?.syncState({ time });
  }, []);

  const handleSelectShot = useCallback((shot: ShotCue) => {
    const audio = audioRef.current;
    if (audio) {
      audio.currentTime = shot.startTime;
    }
    setCurrentTime(shot.startTime);
    setFreeOrbit(false);
    engineRef.current?.syncState({ freeOrbit: false, time: shot.startTime });
    engineRef.current?.jumpToShot(shot);
  }, []);

  const handleToggleRecord = useCallback(async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      return;
    }

    const canvas = engineRef.current?.getCanvasElement();
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      setCaptureMessage('WebM capture is not supported in this browser.');
      window.setTimeout(() => setCaptureMessage(null), 4000);
      return;
    }

    await ensureAudioGraph();

    try {
      const videoStream = canvas.captureStream(30);
      const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
      if (audioDestRef.current) {
        tracks.push(...audioDestRef.current.stream.getAudioTracks());
      }
      const combined = new MediaStream(tracks);

      const mimeCandidates = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ];
      const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

      const recorder = mimeType
        ? new MediaRecorder(combined, { mimeType, videoBitsPerSecond: 6_000_000 })
        : new MediaRecorder(combined);

      recordedChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        if (recordTimerRef.current !== null) {
          clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        setIsRecording(false);
        setRecordingSeconds(0);

        if (recordedChunksRef.current.length > 0) {
          const blob = new Blob(recordedChunksRef.current, { type: mimeType || 'video/webm' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'skin-and-bone-and-name-mv.webm';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          setCaptureMessage('Saved skin-and-bone-and-name-mv.webm');
          window.setTimeout(() => setCaptureMessage(null), 4000);
        }
      };

      recorder.start(1000);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingSeconds(0);
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);

      if (audioRef.current?.paused) {
        await audioRef.current.play();
      }
    } catch (err) {
      setCaptureMessage(err instanceof Error ? err.message : 'Unable to start WebM recording');
      window.setTimeout(() => setCaptureMessage(null), 4000);
    }
  }, [ensureAudioGraph, isRecording]);

  const handleCycleRain = useCallback(() => {
    setRainOverride((prev) => (prev === 'auto' ? 'pour' : prev === 'pour' ? 'off' : 'auto'));
  }, []);

  // Keyboard shortcuts: Space = Play/Pause, H = Hide/Show Director Controls, R = Cycle Rain
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((v) => !v);
      } else if (e.key === 'r' || e.key === 'R') {
        handleCycleRain();
      } else if (e.code === 'Space' && hasStarted) {
        e.preventDefault();
        void handleTogglePlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCycleRain, handleTogglePlay, hasStarted]);

  // Cleanup recorder on unmount
  useEffect(() => {
    return () => {
      if (recordTimerRef.current !== null) clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      void audioCtxRef.current?.close();
    };
  }, []);

  const currentShot = getShotAtTime(currentTime);
  const currentLyric = getLyricAtTime(currentTime);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#0a0b0e]">
      {/* Isolated Full-Viewport WebGL Container */}
      <div ref={canvasMountRef} className="fixed inset-0 h-screen w-screen" />

      {/* Master Audio Track from Repository */}
      {serverReady && (
        <audio
          ref={audioRef}
          src="/api/assets/audio"
          preload="auto"
          crossOrigin="anonymous"
          onEnded={() => {
            setIsPlaying(false);
            if (isRecording && mediaRecorderRef.current?.state === 'recording') {
              mediaRecorderRef.current.stop();
            }
          }}
        />
      )}

      <DirectorHud
        ready={serverReady && threeReady}
        prepProgress={prepProgress}
        prepStatus={prepStatus}
        loadError={loadError}
        contextLost={contextLost}
        hasStarted={hasStarted}
        isPlaying={isPlaying}
        currentTime={currentTime}
        currentShot={currentShot}
        currentLyric={currentLyric}
        dockCollapsed={dockCollapsed}
        showSubtitles={showSubtitles}
        freeOrbit={freeOrbit}
        rainOverride={rainOverride}
        isRecording={isRecording}
        recordingSeconds={recordingSeconds}
        captureMessage={captureMessage}
        onStartPlayback={handleStartPlayback}
        onEnterStudioPaused={handleEnterStudioPaused}
        onTogglePlay={handleTogglePlay}
        onSeek={handleSeek}
        onSelectShot={handleSelectShot}
        onToggleDock={() => setDockCollapsed((v) => !v)}
        onToggleSubtitles={() => setShowSubtitles((v) => !v)}
        onToggleFreeOrbit={() => setFreeOrbit((v) => !v)}
        onCycleRain={handleCycleRain}
        onToggleRecord={handleToggleRecord}
        onRetryLoad={handleRetryLoad}
      />
    </main>
  );
}
