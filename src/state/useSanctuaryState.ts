import { useCallback, useEffect, useRef, useState } from 'react';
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

const STORAGE_KEY = 'sana_sanctuary_v1';

export type AudioSource = 'builtin' | 'youtube';

export interface SanctuaryData {
  coins: number;
  dailyStreak: number;
  lastVisitDate: string; // YYYY-MM-DD
  ownedBottles: string[];
  activeBottleId: string;
  ownedMoods: string[];
  activeMoodId: string;
  ownedEnvironments: EnvironmentId[];
  activeEnvironmentId: EnvironmentId;
  activeTrackId: TrackId;
  youtubeUnlocked: boolean;
  audioSource: AudioSource;
  youtubeUrl: string;
  totalSeconds: number;
  totalPumps: number;
  audioMix: AudioMix;
  audioPresetId: string;
  hasPumpedOnce: boolean;
}

export interface ToastItem {
  id: number;
  label: string;
  tone?: 'gold' | 'sage' | 'neutral';
}

const DEFAULT_MIX: AudioMix = {
  pad: 0.65,
  rain: 0.32,
  chimes: 0.48,
  foley: 0.72,
};

function getTodayStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getYesterdayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getDefaultData(): SanctuaryData {
  return {
    coins: 30,
    dailyStreak: 1,
    lastVisitDate: getTodayStr(),
    ownedBottles: ['pure-apothecary'],
    activeBottleId: 'pure-apothecary',
    ownedMoods: ['morning-spa', 'kyoto-dusk'],
    activeMoodId: 'morning-spa',
    ownedEnvironments: ['minimal'],
    activeEnvironmentId: 'minimal',
    activeTrackId: 'warm-sanctuary',
    youtubeUnlocked: false,
    audioSource: 'builtin',
    youtubeUrl: CURATED_YOUTUBE[0].url,
    totalSeconds: 0,
    totalPumps: 0,
    audioMix: { ...DEFAULT_MIX },
    audioPresetId: 'sanctuary',
    hasPumpedOnce: false,
  };
}

function loadPersistedData(): { data: SanctuaryData; dailyBonus: number; isNewStreak: boolean } {
  const today = getTodayStr();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { data: getDefaultData(), dailyBonus: 0, isNewStreak: false };
    }
    const parsed = JSON.parse(raw) as Partial<SanctuaryData>;
    const base = getDefaultData();

    const validEnvs = Array.isArray(parsed.ownedEnvironments)
      ? parsed.ownedEnvironments.filter((id): id is EnvironmentId => ENVIRONMENTS.some((e) => e.id === id))
      : [];
    const ownedEnvironments: EnvironmentId[] = Array.from(new Set(['minimal', ...validEnvs]));
    const activeEnvironmentId: EnvironmentId =
      typeof parsed.activeEnvironmentId === 'string' &&
      ownedEnvironments.includes(parsed.activeEnvironmentId as EnvironmentId)
        ? (parsed.activeEnvironmentId as EnvironmentId)
        : 'minimal';

    const activeTrackId: TrackId =
      typeof parsed.activeTrackId === 'string' && MUSIC_TRACKS.some((t) => t.id === parsed.activeTrackId)
        ? (parsed.activeTrackId as TrackId)
        : 'warm-sanctuary';

    const youtubeUnlocked = Boolean(parsed.youtubeUnlocked);
    const audioSource: AudioSource =
      parsed.audioSource === 'youtube' && youtubeUnlocked ? 'youtube' : 'builtin';

    const merged: SanctuaryData = {
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : base.coins,
      dailyStreak: typeof parsed.dailyStreak === 'number' && parsed.dailyStreak >= 1 ? Math.floor(parsed.dailyStreak) : 1,
      lastVisitDate: typeof parsed.lastVisitDate === 'string' ? parsed.lastVisitDate : today,
      ownedBottles: Array.isArray(parsed.ownedBottles) && parsed.ownedBottles.length > 0
        ? Array.from(new Set(['pure-apothecary', ...parsed.ownedBottles.filter((id) => BOTTLES.some((b) => b.id === id))]))
        : base.ownedBottles,
      activeBottleId: typeof parsed.activeBottleId === 'string' && BOTTLES.some((b) => b.id === parsed.activeBottleId)
        ? parsed.activeBottleId
        : base.activeBottleId,
      ownedMoods: Array.isArray(parsed.ownedMoods) && parsed.ownedMoods.length > 0
        ? Array.from(new Set(['morning-spa', 'kyoto-dusk', ...parsed.ownedMoods.filter((id) => MOODS.some((m) => m.id === id))]))
        : base.ownedMoods,
      activeMoodId: typeof parsed.activeMoodId === 'string' && MOODS.some((m) => m.id === parsed.activeMoodId)
        ? parsed.activeMoodId
        : base.activeMoodId,
      ownedEnvironments,
      activeEnvironmentId,
      activeTrackId,
      youtubeUnlocked,
      audioSource,
      youtubeUrl: typeof parsed.youtubeUrl === 'string' && parsed.youtubeUrl.trim() ? parsed.youtubeUrl : base.youtubeUrl,
      totalSeconds: typeof parsed.totalSeconds === 'number' && parsed.totalSeconds >= 0 ? Math.floor(parsed.totalSeconds) : 0,
      totalPumps: typeof parsed.totalPumps === 'number' && parsed.totalPumps >= 0 ? Math.floor(parsed.totalPumps) : 0,
      audioMix: {
        pad: typeof parsed.audioMix?.pad === 'number' ? Math.max(0, Math.min(1, parsed.audioMix.pad)) : DEFAULT_MIX.pad,
        rain: typeof parsed.audioMix?.rain === 'number' ? Math.max(0, Math.min(1, parsed.audioMix.rain)) : DEFAULT_MIX.rain,
        chimes: typeof parsed.audioMix?.chimes === 'number' ? Math.max(0, Math.min(1, parsed.audioMix.chimes)) : DEFAULT_MIX.chimes,
        foley: typeof parsed.audioMix?.foley === 'number' ? Math.max(0, Math.min(1, parsed.audioMix.foley)) : DEFAULT_MIX.foley,
      },
      audioPresetId: typeof parsed.audioPresetId === 'string' ? parsed.audioPresetId : 'sanctuary',
      hasPumpedOnce: Boolean(parsed.hasPumpedOnce),
    };

    if (!merged.ownedBottles.includes(merged.activeBottleId)) {
      merged.activeBottleId = 'pure-apothecary';
    }
    if (!merged.ownedMoods.includes(merged.activeMoodId)) {
      merged.activeMoodId = 'morning-spa';
    }

    let dailyBonus = 0;
    let isNewStreak = false;
    if (merged.lastVisitDate !== today) {
      if (merged.lastVisitDate === getYesterdayStr()) {
        merged.dailyStreak += 1;
      } else {
        merged.dailyStreak = 1;
      }
      merged.lastVisitDate = today;
      dailyBonus = 20 + Math.min(merged.dailyStreak * 5, 50);
      merged.coins += dailyBonus;
      isNewStreak = true;
    }

    return { data: merged, dailyBonus, isNewStreak };
  } catch {
    return { data: getDefaultData(), dailyBonus: 0, isNewStreak: false };
  }
}

const PASSIVE_TICK_SECONDS = 10;
const SESSION_MILESTONES: { sec: number; bonus: number; label: string }[] = [
  { sec: 60, bonus: 15, label: '1 min calm · +15' },
  { sec: 180, bonus: 35, label: '3 min calm · +35' },
  { sec: 300, bonus: 60, label: '5 min sanctuary · +60' },
  { sec: 600, bonus: 120, label: '10 min stillness · +120' },
  { sec: 900, bonus: 200, label: '15 min serene · +200' },
];

export function useSanctuaryState() {
  const initRef = useRef<ReturnType<typeof loadPersistedData> | null>(null);
  if (!initRef.current) {
    initRef.current = loadPersistedData();
  }

  const [data, setData] = useState<SanctuaryData>(initRef.current.data);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [passiveProgress, setPassiveProgress] = useState(0);
  const [coinPop, setCoinPop] = useState<{ id: number; amount: number } | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastIdRef = useRef(1);
  const milestonesClaimedRef = useRef<Set<number>>(new Set());
  const passiveAccumRef = useRef(0);
  const lastPumpRewardRef = useRef(0);

  const pushToast = useCallback((label: string, tone: ToastItem['tone'] = 'neutral') => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev.slice(-2), { id, label, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const triggerCoinPop = useCallback((amount: number) => {
    setCoinPop({ id: Date.now() + Math.random(), amount });
    window.setTimeout(() => {
      setCoinPop((prev) => (prev && Date.now() - prev.id > 1100 ? null : prev));
    }, 1250);
  }, []);

  useEffect(() => {
    const { dailyBonus, isNewStreak, data: initData } = initRef.current!;
    if (isNewStreak && dailyBonus > 0) {
      pushToast(`Day ${initData.dailyStreak} streak · +${dailyBonus} coins`, 'gold');
    }
  }, [pushToast]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Storage full or disabled
    }
  }, [data]);

  const activeBottle = BOTTLES.find((b) => b.id === data.activeBottleId) ?? BOTTLES[0];
  const activeMood = MOODS.find((m) => m.id === data.activeMoodId) ?? MOODS[0];
  const activeEnvironment =
    ENVIRONMENTS.find((e) => e.id === data.activeEnvironmentId) ?? ENVIRONMENTS[0];

  const streakMultiplier = Math.min(2.0, 1 + (data.dailyStreak - 1) * 0.1);
  const sessionMultiplier = sessionSeconds >= 300 ? 1.4 : sessionSeconds >= 120 ? 1.2 : 1.0;
  const totalMultiplier = Number(
    (activeBottle.multiplier * activeEnvironment.multiplier * streakMultiplier * sessionMultiplier).toFixed(2)
  );

  const multRef = useRef(totalMultiplier);
  multRef.current = totalMultiplier;

  useEffect(() => {
    const tickMs = 250;
    let secAccum = 0;

    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;

      passiveAccumRef.current += tickMs / 1000;
      secAccum += tickMs / 1000;

      if (passiveAccumRef.current >= PASSIVE_TICK_SECONDS) {
        passiveAccumRef.current -= PASSIVE_TICK_SECONDS;
        const reward = Math.max(1, Math.round(5 * multRef.current));
        setData((prev) => ({
          ...prev,
          coins: prev.coins + reward,
        }));
        triggerCoinPop(reward);
      }

      setPassiveProgress(Math.min(1, passiveAccumRef.current / PASSIVE_TICK_SECONDS));

      if (secAccum >= 1) {
        secAccum -= 1;
        setSessionSeconds((s) => {
          const next = s + 1;
          for (const m of SESSION_MILESTONES) {
            if (next >= m.sec && !milestonesClaimedRef.current.has(m.sec)) {
              milestonesClaimedRef.current.add(m.sec);
              setData((prev) => ({ ...prev, coins: prev.coins + m.bonus }));
              pushToast(m.label, 'sage');
              triggerCoinPop(m.bonus);
            }
          }
          return next;
        });
        setData((prev) => ({
          ...prev,
          totalSeconds: prev.totalSeconds + 1,
        }));
      }
    }, tickMs);

    return () => window.clearInterval(id);
  }, [pushToast, triggerCoinPop]);

  const awardPump = useCallback((): number => {
    const now = Date.now();
    const canEarn = now - lastPumpRewardRef.current >= 1600;
    let earned = 0;
    if (canEarn) {
      lastPumpRewardRef.current = now;
      earned = Math.max(1, Math.round(3 * multRef.current));
      triggerCoinPop(earned);
    }
    setData((prev) => ({
      ...prev,
      coins: prev.coins + earned,
      totalPumps: prev.totalPumps + 1,
      hasPumpedOnce: true,
    }));
    return earned;
  }, [triggerCoinPop]);

  const awardBreathCycle = useCallback(() => {
    const bonus = Math.max(4, Math.round(8 * multRef.current));
    setData((prev) => ({ ...prev, coins: prev.coins + bonus }));
    triggerCoinPop(bonus);
    pushToast(`Serene breath · +${bonus} coins`, 'sage');
  }, [pushToast, triggerCoinPop]);

  const selectOrBuyBottle = useCallback(
    (bottleId: string): 'equipped' | 'unlocked' | 'insufficient' => {
      const bottle = BOTTLES.find((b) => b.id === bottleId);
      if (!bottle) return 'insufficient';
      if (data.ownedBottles.includes(bottleId)) {
        setData((prev) => ({ ...prev, activeBottleId: bottleId }));
        return 'equipped';
      }
      if (data.coins < bottle.cost) {
        pushToast(`Need ${bottle.cost - data.coins} more coins`, 'neutral');
        return 'insufficient';
      }
      setData((prev) => ({
        ...prev,
        coins: prev.coins - bottle.cost,
        ownedBottles: [...prev.ownedBottles, bottleId],
        activeBottleId: bottleId,
      }));
      pushToast(`Unlocked ${bottle.name}`, 'gold');
      return 'unlocked';
    },
    [data.coins, data.ownedBottles, pushToast]
  );

  const selectOrBuyMood = useCallback(
    (moodId: string): 'equipped' | 'unlocked' | 'insufficient' => {
      const mood = MOODS.find((m) => m.id === moodId);
      if (!mood) return 'insufficient';
      if (data.ownedMoods.includes(moodId)) {
        setData((prev) => ({ ...prev, activeMoodId: moodId }));
        return 'equipped';
      }
      if (data.coins < mood.cost) {
        pushToast(`Need ${mood.cost - data.coins} more coins`, 'neutral');
        return 'insufficient';
      }
      setData((prev) => ({
        ...prev,
        coins: prev.coins - mood.cost,
        ownedMoods: [...prev.ownedMoods, moodId],
        activeMoodId: moodId,
      }));
      pushToast(`Unlocked ${mood.name}`, 'sage');
      return 'unlocked';
    },
    [data.coins, data.ownedMoods, pushToast]
  );

  const selectOrBuyEnvironment = useCallback(
    (envId: EnvironmentId): 'equipped' | 'unlocked' | 'insufficient' => {
      const env = ENVIRONMENTS.find((e) => e.id === envId);
      if (!env) return 'insufficient';
      if (data.ownedEnvironments.includes(envId)) {
        setData((prev) => ({ ...prev, activeEnvironmentId: envId }));
        return 'equipped';
      }
      if (data.coins < env.cost) {
        pushToast(`Need ${env.cost - data.coins} more coins`, 'neutral');
        return 'insufficient';
      }
      setData((prev) => ({
        ...prev,
        coins: prev.coins - env.cost,
        ownedEnvironments: [...prev.ownedEnvironments, envId],
        activeEnvironmentId: envId,
      }));
      pushToast(`Upgraded to ${env.name}`, 'gold');
      return 'unlocked';
    },
    [data.coins, data.ownedEnvironments, pushToast]
  );

  const unlockYouTube = useCallback((): boolean => {
    if (data.youtubeUnlocked) return true;
    if (data.coins < YOUTUBE_UPGRADE_COST) {
      pushToast(`Need ${YOUTUBE_UPGRADE_COST - data.coins} more coins`, 'neutral');
      return false;
    }
    setData((prev) => ({
      ...prev,
      coins: prev.coins - YOUTUBE_UPGRADE_COST,
      youtubeUnlocked: true,
      audioSource: 'youtube',
    }));
    pushToast('Unlocked YouTube Playlists', 'gold');
    return true;
  }, [data.coins, data.youtubeUnlocked, pushToast]);

  const setActiveTrack = useCallback((trackId: TrackId) => {
    const track = MUSIC_TRACKS.find((t) => t.id === trackId);
    setData((prev) => ({
      ...prev,
      activeTrackId: trackId,
      audioSource: 'builtin',
      audioMix: track ? { ...track.defaultMix } : prev.audioMix,
      audioPresetId: 'custom',
    }));
  }, []);

  const setAudioSource = useCallback((source: AudioSource) => {
    setData((prev) => ({ ...prev, audioSource: source }));
  }, []);

  const setYouTubeUrl = useCallback((url: string) => {
    setData((prev) => ({ ...prev, youtubeUrl: url, audioSource: 'youtube' }));
  }, []);

  const setAudioMix = useCallback((mix: AudioMix, presetId = 'custom') => {
    setData((prev) => ({ ...prev, audioMix: mix, audioPresetId: presetId }));
  }, []);

  const resetProgress = useCallback(() => {
    const fresh = getDefaultData();
    milestonesClaimedRef.current.clear();
    passiveAccumRef.current = 0;
    setSessionSeconds(0);
    setPassiveProgress(0);
    setData(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    pushToast('Sanctuary reset', 'neutral');
  }, [pushToast]);

  const canAffordNewBottle = BOTTLES.some(
    (b) => !data.ownedBottles.includes(b.id) && data.coins >= b.cost
  );
  const canAffordEnvUpgrade = ENVIRONMENTS.some(
    (e) => !data.ownedEnvironments.includes(e.id) && data.coins >= e.cost
  );

  return {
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
  };
}
