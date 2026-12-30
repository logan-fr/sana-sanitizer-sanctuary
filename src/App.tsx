import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Coins,
  Droplets,
  Eye,
  EyeOff,
  Flame,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Wind,
} from 'lucide-react';
import { AudioEngine } from './audio/AudioEngine';
import { Drawer, type DrawerTab } from './components/Drawer';
import { WelcomeModal } from './components/WelcomeModal';
import type { AudioMix, EnvironmentId, TrackId } from './data/catalog';
import { SanitizerScene } from './scene/SanitizerScene';
import { type AudioSource, useSanctuaryState } from './state/useSanctuaryState';

const BREATH_INHALE = 4;
const BREATH_HOLD = 4;
const BREATH_EXHALE = 6;
const BREATH_CYCLE = BREATH_INHALE + BREATH_HOLD + BREATH_EXHALE; // 14s calm rhythm

export default function App() {
  const {
    data,
    activeBottle,
    activeMood,
    activeEnvironment,
    sessionSeconds,
    passiveProgress,
    streakMultiplier,
    sessionMultiplier,
    totalMultiplier,
    coinPop,
    toasts,
    canAffordNewBottle,
    canAffordEnvUpgrade,
    awardPump,
    awardBreathCycle,
    selectOrBuyBottle,
    selectOrBuyMood,
    selectOrBuyEnvironment,
    unlockYouTube,
    setActiveTrack,
    setAudioSource,
    setYouTubeUrl,
    setAudioMix,
    resetProgress,
  } = useSanctuaryState();

  const stageRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<SanitizerScene | null>(null);
  const audioRef = useRef<AudioEngine | null>(null);
  const comboRef = useRef(0);
  const lastPumpTimeRef = useRef(0);

  const [audioPlaying, setAudioPlaying] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('boutique');
  const [zenHidden, setZenHidden] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState(() => {
    try {
      return window.localStorage.getItem('sana_welcome_seen_v1') !== '1';
    } catch {
      return true;
    }
  });

  const handleDismissWelcome = useCallback(() => {
    setWelcomeOpen(false);
    try {
      window.localStorage.setItem('sana_welcome_seen_v1', '1');
    } catch {
      // ignore storage errors
    }
    audioRef.current?.playSelect();
  }, []);
  const [breathActive, setBreathActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'Inhale' | 'Hold' | 'Exhale'>('Inhale');
  const [breathCycles, setBreathCycles] = useState(0);

  // Latest callbacks kept fresh for the 3D scene pointer handler
  const handlePumpRef = useRef<() => void>(() => {});

  const handlePump = useCallback(() => {
    const now = Date.now();
    if (now - lastPumpTimeRef.current < 2800) {
      comboRef.current = (comboRef.current + 1) % 8;
    } else {
      comboRef.current = 0;
    }
    lastPumpTimeRef.current = now;

    sceneRef.current?.triggerPump();
    audioRef.current?.playPump(activeBottle.chimeScale, comboRef.current);
    awardPump();
  }, [activeBottle.chimeScale, awardPump]);

  handlePumpRef.current = handlePump;

  // Initialize AudioEngine & Three.js Scene once
  useEffect(() => {
    audioRef.current = new AudioEngine();
    audioRef.current.setMix(data.audioMix);
    audioRef.current.setTrack(data.activeTrackId);

    if (stageRef.current) {
      sceneRef.current = new SanitizerScene(
        stageRef.current,
        activeBottle,
        activeMood,
        () => handlePumpRef.current()
      );
      sceneRef.current.setEnvironment(activeEnvironment.id);
    }

    return () => {
      sceneRef.current?.dispose();
      sceneRef.current = null;
      audioRef.current?.dispose();
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync environment upgrades into 3D scene
  const prevEnvIdRef = useRef(activeEnvironment.id);
  useEffect(() => {
    if (prevEnvIdRef.current !== activeEnvironment.id) {
      prevEnvIdRef.current = activeEnvironment.id;
      sceneRef.current?.setEnvironment(activeEnvironment.id);
    }
  }, [activeEnvironment.id]);

  // Sync selected soothing track into AudioEngine
  const prevTrackIdRef = useRef(data.activeTrackId);
  useEffect(() => {
    if (prevTrackIdRef.current !== data.activeTrackId) {
      prevTrackIdRef.current = data.activeTrackId;
      audioRef.current?.setTrack(data.activeTrackId);
    }
  }, [data.activeTrackId]);

  // Sync bottle edition swaps into 3D scene
  const prevBottleIdRef = useRef(activeBottle.id);
  useEffect(() => {
    if (prevBottleIdRef.current !== activeBottle.id) {
      prevBottleIdRef.current = activeBottle.id;
      sceneRef.current?.setBottle(activeBottle, true);
    }
  }, [activeBottle]);

  // Sync environment mood swaps into 3D scene & browser theme-color
  const prevMoodIdRef = useRef(activeMood.id);
  useEffect(() => {
    document.documentElement.dataset.theme = activeMood.isDark ? 'dark' : 'light';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', activeMood.themeColor);

    if (prevMoodIdRef.current !== activeMood.id) {
      prevMoodIdRef.current = activeMood.id;
      sceneRef.current?.setMood(activeMood);
    }
  }, [activeMood]);

  // Sync audio mixer sliders to AudioEngine
  useEffect(() => {
    audioRef.current?.setMix(data.audioMix);
  }, [data.audioMix]);

  const handleToggleAudio = useCallback(() => {
    if (!audioRef.current) return;
    if (data.audioSource === 'youtube') {
      // Switch back to built-in audio and start playing
      setAudioSource('builtin');
      audioRef.current.start();
      setAudioPlaying(true);
      return;
    }
    const playing = audioRef.current.toggle();
    setAudioPlaying(playing);
  }, [data.audioSource, setAudioSource]);

  const handleSelectEnvironment = useCallback(
    (id: EnvironmentId) => {
      const result = selectOrBuyEnvironment(id);
      if (result === 'unlocked') {
        audioRef.current?.playUnlock();
      } else if (result === 'equipped') {
        audioRef.current?.playSelect();
      }
    },
    [selectOrBuyEnvironment]
  );

  const handleSelectTrack = useCallback(
    (id: TrackId) => {
      setActiveTrack(id);
      audioRef.current?.setTrack(id);
      if (!audioPlaying) {
        audioRef.current?.start();
        setAudioPlaying(true);
      } else {
        audioRef.current?.playSelect();
      }
    },
    [audioPlaying, setActiveTrack]
  );

  const handleUnlockYouTube = useCallback(() => {
    const ok = unlockYouTube();
    if (ok) {
      audioRef.current?.stop();
      setAudioPlaying(false);
      audioRef.current?.playUnlock();
    }
  }, [unlockYouTube]);

  const handleAudioSourceChange = useCallback(
    (source: AudioSource) => {
      if (source === 'youtube' && data.youtubeUnlocked) {
        audioRef.current?.stop();
        setAudioPlaying(false);
      }
      setAudioSource(source);
    },
    [data.youtubeUnlocked, setAudioSource]
  );

  const handleYouTubeUrlSubmit = useCallback(
    (url: string) => {
      audioRef.current?.stop();
      setAudioPlaying(false);
      setYouTubeUrl(url);
    },
    [setYouTubeUrl]
  );

  const handleSelectBottle = useCallback(
    (id: string) => {
      const result = selectOrBuyBottle(id);
      if (result === 'unlocked') {
        audioRef.current?.playUnlock();
      } else if (result === 'equipped') {
        audioRef.current?.playSelect();
      }
    },
    [selectOrBuyBottle]
  );

  const handleSelectMood = useCallback(
    (id: string) => {
      const result = selectOrBuyMood(id);
      if (result === 'unlocked') {
        audioRef.current?.playUnlock();
      } else if (result === 'equipped') {
        audioRef.current?.playSelect();
      }
    },
    [selectOrBuyMood]
  );

  const handleMixChange = useCallback(
    (mix: AudioMix, presetId = 'custom') => {
      setAudioMix(mix, presetId);
    },
    [setAudioMix]
  );

  const openTab = useCallback((tab: DrawerTab) => {
    audioRef.current?.playSelect();
    setDrawerTab(tab);
    setDrawerOpen(true);
  }, []);

  // Guided breathing cadence loop (4s Inhale · 4s Hold · 6s Exhale)
  useEffect(() => {
    if (!breathActive) {
      sceneRef.current?.setBreathState(false, 0);
      return;
    }

    const startTime = performance.now();
    let lastCycle = 0;
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const cycleIndex = Math.floor(elapsed / BREATH_CYCLE);
      const t = elapsed % BREATH_CYCLE;

      if (cycleIndex > lastCycle) {
        lastCycle = cycleIndex;
        setBreathCycles((c) => c + 1);
        awardBreathCycle();
        audioRef.current?.playBreathComplete();
      }

      let norm = 0;
      let phase: 'Inhale' | 'Hold' | 'Exhale' = 'Inhale';
      if (t < BREATH_INHALE) {
        phase = 'Inhale';
        const p = t / BREATH_INHALE;
        norm = 0.5 - 0.5 * Math.cos(p * Math.PI);
      } else if (t < BREATH_INHALE + BREATH_HOLD) {
        phase = 'Hold';
        norm = 1;
      } else {
        phase = 'Exhale';
        const p = (t - BREATH_INHALE - BREATH_HOLD) / BREATH_EXHALE;
        norm = 0.5 + 0.5 * Math.cos(p * Math.PI);
      }

      setBreathPhase((prev) => (prev === phase ? prev : phase));
      sceneRef.current?.setBreathState(true, norm);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [breathActive, awardBreathCycle]);

  // Tactile keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' && !welcomeOpen) {
        e.preventDefault();
        handlePumpRef.current();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleAudio();
      } else if (e.key === 'b' || e.key === 'B') {
        setBreathActive((b) => !b);
      } else if (e.key === 's' || e.key === 'S') {
        setDrawerOpen((o) => {
          if (!o) setDrawerTab('boutique');
          return !o;
        });
      } else if (e.key === 'h' || e.key === 'H') {
        setZenHidden((z) => !z);
      } else if (e.key === 'Escape') {
        setDrawerOpen(false);
        setZenHidden(false);
        if (welcomeOpen) handleDismissWelcome();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleToggleAudio, welcomeOpen, handleDismissWelcome]);

  // SVG circular progress ring math
  const ringR = 10.5;
  const ringC = 2 * Math.PI * ringR;
  const ringOffset = ringC * (1 - passiveProgress);

  return (
    <div className="app-root">
      {/* Live 3D Sanitizer Canvas */}
      <div
        ref={stageRef}
        className="canvas-stage"
        aria-label="Interactive 3D Sanitizer Model — drag to rotate, click bottle to pump"
      />
      <div className="vignette-overlay" aria-hidden="true" />

      {/* Main Floating Editorial HUD */}
      <div className={`hud-layer ${zenHidden ? 'hud-hidden' : ''}`}>
        <header className="top-bar">
          <div className="brand-mark">
            <h1 className="brand-title">SANA</h1>
            <span className="brand-sub">
              {activeBottle.edition} · {activeBottle.name}
              {activeEnvironment.id !== 'minimal' ? ` · ${activeEnvironment.name}` : ''}
              {sessionMultiplier > 1 ? ` · ${sessionMultiplier}× Calm` : ''}
            </span>
          </div>

          <div className="status-cluster">
            <div
              className="glass-pill streak-badge"
              title={`Daily streak: ${data.dailyStreak} day${data.dailyStreak === 1 ? '' : 's'} (${streakMultiplier.toFixed(1)}× bonus)`}
            >
              <Flame size={14} />
              <span>{data.dailyStreak}d</span>
            </div>

            <div className="glass-pill" style={{ position: 'relative' }}>
              <span className="pill-coin-wrap" aria-hidden="true">
                <svg className="coin-progress-svg" viewBox="0 0 26 26">
                  <circle className="coin-progress-bg" cx="13" cy="13" r={ringR} />
                  <circle
                    className="coin-progress-fg"
                    cx="13"
                    cy="13"
                    r={ringR}
                    strokeDasharray={ringC}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <Coins size={12} color="var(--gold)" />
              </span>
              <span>{data.coins.toLocaleString()}</span>
              <span className="rate-tag">{totalMultiplier}×</span>
              {coinPop && (
                <span key={coinPop.id} className="coin-pop">
                  +{coinPop.amount}
                </span>
              )}
            </div>

            <button
              className="glass-pill icon-only interactive"
              onClick={handleToggleAudio}
              aria-label={audioPlaying ? 'Mute soothing music' : 'Play soothing music'}
              title={audioPlaying ? 'Pause music (M)' : 'Play soothing music (M)'}
            >
              <div className={`wave-bars ${audioPlaying ? 'playing' : ''}`}>
                <span />
                <span />
                <span />
              </div>
            </button>

            <button
              className="glass-pill icon-only interactive"
              onClick={() => setZenHidden(true)}
              aria-label="Hide interface for focus mode"
              title="Zen mode (H)"
            >
              <EyeOff size={15} />
            </button>
          </div>
        </header>

        {/* Guided Breathing Prompt */}
        {breathActive && (
          <div className="breath-prompt" aria-live="polite">
            <span className="breath-phase-word">{breathPhase}</span>
            <span className="breath-cycle-meta">
              4 · 4 · 6 Rhythm {breathCycles > 0 ? `· ${breathCycles} cycles` : ''}
            </span>
          </div>
        )}

        {/* Serene Toast Notifications */}
        <div className="toast-stack" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast-item ${t.tone ?? 'neutral'}`}>
              {t.label}
            </div>
          ))}
        </div>

        {/* Gentle first-visit cue */}
        {!data.hasPumpedOnce && !drawerOpen && !breathActive && (
          <div className="tap-hint">Drag to orbit · Tap bottle to pump</div>
        )}

        {/* Floating Bottom Glass Dock */}
        <nav className="bottom-dock-wrap" aria-label="Sanctuary controls">
          <div className="bottom-dock">
            <button
              className="dock-btn primary"
              onClick={handlePump}
              aria-label="Pump sanitizer"
            >
              <Droplets size={15} />
              <span className="dock-label">Pump</span>
            </button>

            <div className="dock-divider" aria-hidden="true" />

            <button
              className={`dock-btn ${breathActive ? 'active' : ''}`}
              onClick={() => {
                audioRef.current?.playSelect();
                setBreathActive((b) => !b);
              }}
              aria-pressed={breathActive}
              aria-label="Toggle breathing guide"
            >
              <Wind size={15} />
              <span className="dock-label">Breathe</span>
            </button>

            <button
              className={`dock-btn ${drawerOpen && drawerTab === 'boutique' ? 'active' : ''}`}
              onClick={() => openTab('boutique')}
              aria-label="Open boutique editions shop"
            >
              <Sparkles size={15} />
              <span className="dock-label">Boutique</span>
              {canAffordNewBottle && <span className="afford-dot" aria-label="New edition affordable" />}
            </button>

            <button
              className={`dock-btn ${drawerOpen && drawerTab === 'ambience' ? 'active' : ''}`}
              onClick={() => openTab('ambience')}
              aria-label="Open space upgrades and lighting moods"
            >
              <Sun size={15} />
              <span className="dock-label">Space</span>
              {canAffordEnvUpgrade && <span className="afford-dot" aria-label="Environment upgrade affordable" />}
            </button>

            <button
              className={`dock-btn ${drawerOpen && drawerTab === 'sound' ? 'active' : ''}`}
              onClick={() => openTab('sound')}
              aria-label="Open soundscape mixer"
            >
              <SlidersHorizontal size={15} />
              <span className="dock-label">Sound</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Minimal reveal button in Zen Hide Mode */}
      {zenHidden && (
        <button
          className="glass-pill interactive zen-exit-btn"
          onClick={() => setZenHidden(false)}
          aria-label="Show controls"
        >
          <Eye size={14} />
          Show UI
        </button>
      )}

      {/* Boutique / Ambience / Sound Drawer */}
      <Drawer
        open={drawerOpen}
        tab={drawerTab}
        onTabChange={setDrawerTab}
        onClose={() => setDrawerOpen(false)}
        data={data}
        sessionSeconds={sessionSeconds}
        streakMultiplier={streakMultiplier}
        totalMultiplier={totalMultiplier}
        audioPlaying={audioPlaying}
        onToggleAudio={handleToggleAudio}
        onSelectBottle={handleSelectBottle}
        onSelectMood={handleSelectMood}
        onSelectEnvironment={handleSelectEnvironment}
        onSelectTrack={handleSelectTrack}
        onUnlockYouTube={handleUnlockYouTube}
        onAudioSourceChange={handleAudioSourceChange}
        onYouTubeUrlSubmit={handleYouTubeUrlSubmit}
        onMixChange={handleMixChange}
        onReset={resetProgress}
      />

      {/* Welcome Intro Modal */}
      <WelcomeModal open={welcomeOpen} onDismiss={handleDismissWelcome} />
    </div>
  );
}
