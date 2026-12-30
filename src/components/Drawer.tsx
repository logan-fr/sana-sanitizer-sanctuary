import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Coins,
  ExternalLink,
  Lock,
  Music,
  Pause,
  Play,
  PlayCircle,
  Sparkles,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import {
  BOTTLES,
  CURATED_YOUTUBE,
  ENVIRONMENTS,
  MOODS,
  MUSIC_TRACKS,
  YOUTUBE_UPGRADE_COST,
  type AudioMix,
  type EnvironmentId,
  type TrackId,
} from '../data/catalog';
import type { AudioSource, SanctuaryData } from '../state/useSanctuaryState';
import { parseYouTubeInput } from '../utils/youtube';

export type DrawerTab = 'boutique' | 'ambience' | 'sound';

interface DrawerProps {
  open: boolean;
  tab: DrawerTab;
  onTabChange: (tab: DrawerTab) => void;
  onClose: () => void;
  data: SanctuaryData;
  sessionSeconds: number;
  streakMultiplier: number;
  totalMultiplier: number;
  audioPlaying: boolean;
  onToggleAudio: () => void;
  onSelectBottle: (id: string) => void;
  onSelectMood: (id: string) => void;
  onSelectEnvironment: (id: EnvironmentId) => void;
  onSelectTrack: (id: TrackId) => void;
  onUnlockYouTube: () => void;
  onAudioSourceChange: (source: AudioSource) => void;
  onYouTubeUrlSubmit: (url: string) => void;
  onMixChange: (mix: AudioMix, presetId?: string) => void;
  onReset: () => void;
}

function formatDuration(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  if (m < 60) return `${m}m ${sec % 60}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

export function Drawer({
  open,
  tab,
  onTabChange,
  onClose,
  data,
  sessionSeconds,
  streakMultiplier,
  totalMultiplier,
  audioPlaying,
  onToggleAudio,
  onSelectBottle,
  onSelectMood,
  onSelectEnvironment,
  onSelectTrack,
  onUnlockYouTube,
  onAudioSourceChange,
  onYouTubeUrlSubmit,
  onMixChange,
  onReset,
}: DrawerProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [urlDraft, setUrlDraft] = useState(data.youtubeUrl);
  const [urlError, setUrlError] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [tab]);

  const parsedActiveYt = parseYouTubeInput(data.youtubeUrl);

  const sliderMeta: { key: keyof AudioMix; label: string; desc: string }[] = [
    { key: 'pad', label: 'Music Volume', desc: 'Studio ambient track loop' },
    { key: 'rain', label: 'Soft Rain', desc: 'Optional filtered gentle rainfall' },
    { key: 'foley', label: 'Pump Foley', desc: 'Tactile gel mist & drop sound' },
  ];

  const handleLoadUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseYouTubeInput(urlDraft);
    if (!parsed) {
      setUrlError('Paste a valid YouTube video, live stream, or playlist link.');
      return;
    }
    setUrlError(null);
    onYouTubeUrlSubmit(urlDraft.trim());
  };

  return (
    <>
      <div
        className={`drawer-backdrop ${open ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className={`drawer-panel ${open ? 'open' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Sanctuary Drawer"
        aria-hidden={!open}
      >
        <div className="drawer-header">
          <h2 className="drawer-title">
            {tab === 'boutique' && 'Boutique'}
            {tab === 'ambience' && 'Space & Mood'}
            {tab === 'sound' && 'Soundscape'}
          </h2>
          <button
            className="drawer-close"
            onClick={onClose}
            aria-label="Close drawer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="drawer-tabs" role="tablist">
          <button
            role="tab"
            aria-selected={tab === 'boutique'}
            className={`tab-btn ${tab === 'boutique' ? 'active' : ''}`}
            onClick={() => onTabChange('boutique')}
          >
            <Sparkles size={12} style={{ marginRight: 5, verticalAlign: -1 }} />
            Editions
          </button>
          <button
            role="tab"
            aria-selected={tab === 'ambience'}
            className={`tab-btn ${tab === 'ambience' ? 'active' : ''}`}
            onClick={() => onTabChange('ambience')}
          >
            <Sun size={12} style={{ marginRight: 5, verticalAlign: -1 }} />
            Space
          </button>
          <button
            role="tab"
            aria-selected={tab === 'sound'}
            className={`tab-btn ${tab === 'sound' ? 'active' : ''}`}
            onClick={() => onTabChange('sound')}
          >
            <Volume2 size={12} style={{ marginRight: 5, verticalAlign: -1 }} />
            Audio
          </button>
        </div>

        <div className="drawer-body" ref={bodyRef}>
          {tab === 'boutique' && (
            <>
              {BOTTLES.map((bottle) => {
                const owned = data.ownedBottles.includes(bottle.id);
                const active = data.activeBottleId === bottle.id;
                const affordable = data.coins >= bottle.cost;

                return (
                  <div
                    key={bottle.id}
                    className={`bottle-card ${active ? 'active' : ''}`}
                  >
                    <div
                      className="bottle-swatch"
                      style={{ background: bottle.swatchGradient }}
                      aria-hidden="true"
                    >
                      <div className="swatch-bottle-icon">
                        <div className="swatch-cap" />
                        <div className="swatch-body" />
                      </div>
                    </div>

                    <div className="bottle-info">
                      <div className="bottle-top-row">
                        <span className="bottle-name">{bottle.name}</span>
                        <span className="bottle-mult">{bottle.multiplier}×</span>
                      </div>
                      <span className="bottle-notes">{bottle.notes}</span>
                      <p className="bottle-desc">{bottle.description}</p>
                      <div className="bottle-action-row">
                        <span className="bottle-edition">ED. {bottle.edition} · {bottle.subtitle}</span>
                        {active ? (
                          <span className="card-cta active">
                            <Check size={12} /> Active
                          </span>
                        ) : owned ? (
                          <button
                            className="card-cta equip"
                            onClick={() => onSelectBottle(bottle.id)}
                          >
                            Equip
                          </button>
                        ) : (
                          <button
                            className="card-cta buy"
                            disabled={!affordable}
                            onClick={() => onSelectBottle(bottle.id)}
                          >
                            <Coins size={11} />
                            {bottle.cost.toLocaleString()}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="stats-card">
                <div className="stats-grid">
                  <div className="stat-cell">
                    <span className="stat-num">{formatDuration(sessionSeconds)}</span>
                    <span className="stat-lbl">This Stay</span>
                  </div>
                  <div className="stat-cell">
                    <span className="stat-num">{totalMultiplier}×</span>
                    <span className="stat-lbl">Coin Rate</span>
                  </div>
                  <div className="stat-cell">
                    <span className="stat-num">{data.totalPumps}</span>
                    <span className="stat-lbl">Pumps</span>
                  </div>
                </div>
                <div className="reset-row">
                  <span>
                    Day {data.dailyStreak} streak ({streakMultiplier.toFixed(1)}×) · {formatDuration(data.totalSeconds)} total
                  </span>
                  {confirmReset ? (
                    <span style={{ display: 'inline-flex', gap: 8 }}>
                      <button
                        className="reset-btn"
                        onClick={() => {
                          onReset();
                          setConfirmReset(false);
                        }}
                      >
                        Confirm
                      </button>
                      <button
                        className="reset-btn"
                        onClick={() => setConfirmReset(false)}
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      className="reset-btn"
                      onClick={() => setConfirmReset(true)}
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'ambience' && (
            <>
              <div className="section-heading">Environment Upgrades</div>
              <p className="keyboard-hint">
                Upgrade the physical sanctuary around your sanitizer and boost your passive coin rate.
              </p>

              <div className="env-list">
                {ENVIRONMENTS.map((env) => {
                  const owned = data.ownedEnvironments.includes(env.id);
                  const active = data.activeEnvironmentId === env.id;
                  const affordable = data.coins >= env.cost;
                  return (
                    <div
                      key={env.id}
                      className={`env-card ${active ? 'active' : ''}`}
                    >
                      <div
                        className="env-swatch"
                        style={{ background: env.previewGradient }}
                        aria-hidden="true"
                      >
                        <span className="env-tier-num">{env.tier}</span>
                      </div>
                      <div className="bottle-info">
                        <div className="bottle-top-row">
                          <span className="bottle-name" style={{ fontSize: 17 }}>{env.name}</span>
                          <span className="bottle-mult">{env.multiplier}×</span>
                        </div>
                        <span className="bottle-notes">{env.subtitle}</span>
                        <p className="bottle-desc">{env.description}</p>
                        <div className="bottle-action-row">
                          <span className="bottle-edition">Tier {env.tier}</span>
                          {active ? (
                            <span className="card-cta active">
                              <Check size={12} /> Active
                            </span>
                          ) : owned ? (
                            <button
                              className="card-cta equip"
                              onClick={() => onSelectEnvironment(env.id)}
                            >
                              Equip
                            </button>
                          ) : (
                            <button
                              className="card-cta buy"
                              disabled={!affordable}
                              onClick={() => onSelectEnvironment(env.id)}
                            >
                              <Coins size={11} />
                              {env.cost.toLocaleString()}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="section-heading" style={{ marginTop: 10 }}>Lighting Moods</div>
              <div className="mood-grid">
                {MOODS.map((mood) => {
                  const owned = data.ownedMoods.includes(mood.id);
                  const active = data.activeMoodId === mood.id;
                  return (
                    <button
                      key={mood.id}
                      className={`mood-card ${active ? 'active' : ''}`}
                      onClick={() => onSelectMood(mood.id)}
                    >
                      <div
                        className="mood-preview"
                        style={{ background: mood.previewGradient }}
                      />
                      <div className="mood-meta">
                        <span className="mood-name">{mood.name}</span>
                        <span className="mood-sub">{mood.subtitle}</span>
                        <span className={`mood-status ${owned ? 'owned' : ''}`}>
                          {active ? (
                            <>
                              <Check size={11} /> Active
                            </>
                          ) : owned ? (
                            'Select'
                          ) : (
                            <>
                              <Lock size={10} /> {mood.cost} coins
                            </>
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <p className="keyboard-hint" style={{ marginTop: 6 }}>
                Shortcuts: <strong>Space</strong> pump · <strong>M</strong> audio · <strong>B</strong> breathe · <strong>H</strong> hide UI.
              </p>
            </>
          )}

          {tab === 'sound' && (
            <>
              {/* Source Switcher: Built-in 3 Tracks vs Unlockable YouTube Playlists */}
              <div className="source-switch" role="tablist" aria-label="Audio source">
                <button
                  role="tab"
                  aria-selected={data.audioSource === 'builtin'}
                  className={`source-btn ${data.audioSource === 'builtin' ? 'active' : ''}`}
                  onClick={() => onAudioSourceChange('builtin')}
                >
                  <Music size={13} />
                  Sanctuary Audio
                </button>
                <button
                  role="tab"
                  aria-selected={data.audioSource === 'youtube'}
                  className={`source-btn ${data.audioSource === 'youtube' ? 'active' : ''}`}
                  onClick={() => onAudioSourceChange('youtube')}
                >
                  <PlayCircle size={13} />
                  YouTube
                  {!data.youtubeUnlocked && (
                    <Lock size={10} style={{ opacity: 0.65 }} />
                  )}
                </button>
              </div>

              {data.audioSource === 'builtin' ? (
                <>
                  <div className="audio-master-card">
                    <div>
                      <div style={{ fontFamily: 'var(--font-serif)', fontSize: 19, fontWeight: 500 }}>
                        {audioPlaying ? 'Soothing audio playing' : 'Soothing audio paused'}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-faint)' }}>
                        3 studio-recorded calming loops.
                      </div>
                    </div>
                    <button
                      className="glass-pill interactive"
                      onClick={onToggleAudio}
                      aria-label={audioPlaying ? 'Pause soothing audio' : 'Play soothing audio'}
                    >
                      {audioPlaying ? <Pause size={14} /> : <Play size={14} />}
                      {audioPlaying ? 'Pause' : 'Play'}
                    </button>
                  </div>

                  <div className="section-heading">Choose Music</div>
                  <div className="track-list">
                    {MUSIC_TRACKS.map((track) => {
                      const active = data.activeTrackId === track.id;
                      return (
                        <button
                          key={track.id}
                          className={`track-card ${active ? 'active' : ''}`}
                          onClick={() => onSelectTrack(track.id)}
                        >
                          <span className="track-index">{track.index}</span>
                          <div className="track-meta">
                            <span className="track-name">{track.name}</span>
                            <span className="track-sub">{track.subtitle}</span>
                          </div>
                          <span className={`track-tag ${active ? 'active' : ''}`}>
                            {active ? 'Selected' : track.moodTag}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="section-heading" style={{ marginTop: 4 }}>Mix Layers</div>
                  <div className="slider-group">
                    {sliderMeta.map((s) => {
                      const val = data.audioMix[s.key];
                      return (
                        <div key={s.key} className="slider-row">
                          <div className="slider-label-row">
                            <span>{s.label}</span>
                            <span className="slider-val">{Math.round(val * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.01}
                            value={val}
                            className="sanctuary-slider"
                            aria-label={`${s.label} volume`}
                            onChange={(e) =>
                              onMixChange(
                                { ...data.audioMix, [s.key]: parseFloat(e.target.value) },
                                'custom'
                              )
                            }
                          />
                          <span style={{ fontSize: 10.5, color: 'var(--ink-faint)' }}>{s.desc}</span>
                        </div>
                      );
                    })}
                  </div>

                  <p className="keyboard-hint" style={{ marginTop: 4, textAlign: 'center' }}>
                    Music by{' '}
                    <a
                      href="https://incompetech.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: 'inherit', textDecoration: 'underline' }}
                    >
                      Kevin MacLeod
                    </a>{' '}
                    · CC BY 4.0
                  </p>
                </>
              ) : !data.youtubeUnlocked ? (
                <div className="yt-lock-card">
                  <div className="yt-lock-icon">
                    <PlayCircle size={24} />
                  </div>
                  <h3 className="yt-lock-title">YouTube Sanctuary Playlists</h3>
                  <p className="yt-lock-desc">
                    Unlock the ability to play curated calming livestreams or paste your own soothing YouTube playlists directly inside SANA while keeping the 3D sanctuary open.
                  </p>
                  <button
                    className="card-cta buy yt-unlock-btn"
                    disabled={data.coins < YOUTUBE_UPGRADE_COST}
                    onClick={onUnlockYouTube}
                  >
                    <Coins size={13} />
                    Unlock · {YOUTUBE_UPGRADE_COST} coins
                  </button>
                  {data.coins < YOUTUBE_UPGRADE_COST && (
                    <span className="yt-need-note">
                      Stay {Math.ceil((YOUTUBE_UPGRADE_COST - data.coins) / 5) * 10}s or pump to earn more coins.
                    </span>
                  )}
                </div>
              ) : (
                <>
                  <div className="section-heading">Curated Playlists</div>
                  <div className="track-list">
                    {CURATED_YOUTUBE.map((item) => {
                      const active = data.youtubeUrl.trim() === item.url;
                      return (
                        <button
                          key={item.id}
                          className={`track-card ${active ? 'active' : ''}`}
                          onClick={() => {
                            setUrlDraft(item.url);
                            setUrlError(null);
                            onYouTubeUrlSubmit(item.url);
                          }}
                        >
                          <PlayCircle size={16} style={{ flexShrink: 0, opacity: 0.78 }} />
                          <div className="track-meta">
                            <span className="track-name">{item.label}</span>
                            <span className="track-sub">{item.subtitle}</span>
                          </div>
                          {active && <span className="track-tag active">Playing</span>}
                        </button>
                      );
                    })}
                  </div>

                  <div className="section-heading" style={{ marginTop: 4 }}>Custom YouTube URL</div>
                  <form className="yt-form" onSubmit={handleLoadUrl}>
                    <input
                      type="url"
                      className="yt-input"
                      placeholder="Paste YouTube video or playlist URL…"
                      value={urlDraft}
                      onChange={(e) => setUrlDraft(e.target.value)}
                      aria-label="YouTube video or playlist URL"
                    />
                    <button type="submit" className="card-cta buy" style={{ height: 36, padding: '0 14px' }}>
                      Load
                    </button>
                  </form>
                  {urlError && <span className="yt-error">{urlError}</span>}

                  {parsedActiveYt && (
                    <a
                      href={parsedActiveYt.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="yt-external-link"
                    >
                      Open in YouTube <ExternalLink size={11} />
                    </a>
                  )}
                </>
              )}
            </>
          )}
        </div>

        {/* Single persistent YouTube iframe so music plays uninterrupted even when closing drawer or switching tabs */}
        {data.youtubeUnlocked && data.audioSource === 'youtube' && parsedActiveYt && (
          <div
            className={`yt-persistent-frame ${open && tab === 'sound' ? 'visible' : 'hidden-audio'}`}
          >
            <iframe
              key={parsedActiveYt.embedUrl}
              src={parsedActiveYt.embedUrl}
              title="SANA YouTube Soothing Playlist"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        )}
      </aside>
    </>
  );
}
