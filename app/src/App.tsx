import { useCallback, useEffect, useState } from 'react';
import { BalancingStudio } from './components/BalancingStudio';
import { PlayableGame } from './components/PlayableGame';
import { PresentationDeck } from './components/PresentationDeck';
import { OfflineIndicator } from './components/PWAInstallButton';
import { LiveOpsModal, ShopModal } from './components/ShopAndLiveOpsModals';
import { TitleScreen } from './components/TitleScreen';
import { ActiveAdRequest, WebAdPlayerModal } from './components/WebAdSystem';
import { WorldMapView } from './components/WorldMapView';
import {
  CHAPTERS,
  DAILY_QUESTS,
  DEFAULT_AD_CONFIG,
  DEFAULT_ECONOMY,
  DEFAULT_LEVELS,
  DEFAULT_PROFILE,
  LIVEOPS_MILESTONES,
} from './data/defaultConfig';
import {
  AdConfig,
  AdImpressionLog,
  AppWorkspace,
  EconomyConfig,
  LevelConfig,
  PlayerProfile,
  ShopOffer,
  TelemetryEntry,
} from './types/game';
import { soundEngine } from './utils/soundEngine';

const STORAGE_KEYS = {
  profile: 'sunstone_profile_v2',
  levels: 'sunstone_levels_v2',
  economy: 'sunstone_economy_v2',
  adConfig: 'sunstone_ad_config_v2',
  adLogs: 'sunstone_ad_logs_v2',
  telemetry: 'sunstone_telemetry_v2',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as T;
    if (typeof fallback === 'object' && fallback !== null && !Array.isArray(fallback)) {
      return { ...fallback, ...(parsed as Record<string, unknown>) } as T;
    }
    return parsed;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [workspace, setWorkspace] = useState<AppWorkspace>('TITLE');
  const [levels, setLevels] = useState<LevelConfig[]>(() => {
    const stored = loadFromStorage<LevelConfig[]>(STORAGE_KEYS.levels, DEFAULT_LEVELS);
    return stored.length >= 108 ? stored : DEFAULT_LEVELS;
  });
  const [economy, setEconomy] = useState<EconomyConfig>(() =>
    loadFromStorage(STORAGE_KEYS.economy, DEFAULT_ECONOMY)
  );
  const [adConfig, setAdConfig] = useState<AdConfig>(() =>
    loadFromStorage(STORAGE_KEYS.adConfig, DEFAULT_AD_CONFIG)
  );
  const [adLogs, setAdLogs] = useState<AdImpressionLog[]>(() =>
    loadFromStorage(STORAGE_KEYS.adLogs, [])
  );
  const [profile, setProfile] = useState<PlayerProfile>(() =>
    loadFromStorage(STORAGE_KEYS.profile, DEFAULT_PROFILE)
  );
  const [telemetry, setTelemetry] = useState<TelemetryEntry[]>(() =>
    loadFromStorage(STORAGE_KEYS.telemetry, [])
  );
  const [activeLevelId, setActiveLevelId] = useState<number>(1);
  const [activeAdRequest, setActiveAdRequest] = useState<ActiveAdRequest | null>(null);
  const [mapShopOpen, setMapShopOpen] = useState(false);
  const [mapLiveOpsOpen, setMapLiveOpsOpen] = useState(false);

  useEffect(() => {
    soundEngine.enabled = profile.soundEnabled;
  }, [profile.soundEnabled]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
      window.localStorage.setItem(STORAGE_KEYS.levels, JSON.stringify(levels));
      window.localStorage.setItem(STORAGE_KEYS.economy, JSON.stringify(economy));
      window.localStorage.setItem(STORAGE_KEYS.adConfig, JSON.stringify(adConfig));
      window.localStorage.setItem(STORAGE_KEYS.adLogs, JSON.stringify(adLogs));
      window.localStorage.setItem(STORAGE_KEYS.telemetry, JSON.stringify(telemetry));
    } catch {
      // Ignore storage quota errors
    }
  }, [adConfig, adLogs, economy, levels, profile, telemetry]);

  const activeLevel = levels.find((l) => l.id === activeLevelId) ?? levels[0];

  const handleToggleSound = useCallback(() => {
    setProfile((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const handleStartPlay = useCallback((levelId?: number) => {
    if (typeof levelId === 'number') setActiveLevelId(levelId);
    setWorkspace('PLAY');
  }, []);

  const handleUpdateLevel = useCallback((levelId: number, patch: Partial<LevelConfig>) => {
    setLevels((prev) => prev.map((l) => (l.id === levelId ? { ...l, ...patch } : l)));
  }, []);

  const handleResetLevels = useCallback(() => {
    setLevels(DEFAULT_LEVELS);
    setActiveLevelId(1);
  }, []);

  const handleUpdateEconomy = useCallback((patch: Partial<EconomyConfig>) => {
    setEconomy((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetEconomy = useCallback(() => {
    setEconomy(DEFAULT_ECONOMY);
  }, []);

  const handleUpdateAdConfig = useCallback((patch: Partial<AdConfig>) => {
    setAdConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetAdConfig = useCallback(() => {
    setAdConfig(DEFAULT_AD_CONFIG);
  }, []);

  const handleSaveAndPlayCustomLevel = useCallback((customLevel: LevelConfig) => {
    setLevels((prev) => {
      const withoutOldCustom = prev.filter((l) => l.id !== customLevel.id);
      return [...withoutOldCustom, customLevel];
    });
    setActiveLevelId(customLevel.id);
    setWorkspace('PLAY');
  }, []);

  // Unified Web Ad Trigger Dispatcher + Impression Revenue Logger
  const handleTriggerAd = useCallback(
    (req: ActiveAdRequest) => {
      if (!adConfig.enabled) {
        req.onComplete(false);
        return;
      }

      setActiveAdRequest({
        ...req,
        onComplete: (clickedSponsor) => {
          const ecpm =
            req.format === 'rewarded' ? adConfig.ecpmRewardedUsd : adConfig.ecpmInterstitialUsd;
          const estRev = ecpm / 1000 + (clickedSponsor ? 0.015 : 0);

          const log: AdImpressionLog = {
            id: `ad_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            timestamp: Date.now(),
            placement: req.placement,
            format: req.format,
            completed: true,
            clicked: clickedSponsor,
            estimatedRevenueUsd: estRev,
            levelId: req.levelId,
          };

          setAdLogs((prev) => [log, ...prev].slice(0, 100));
          if (req.format === 'rewarded') {
            setProfile((prev) => ({
              ...prev,
              questProgress: {
                ...prev.questProgress,
                ads_watched: prev.questProgress.ads_watched + 1,
              },
            }));
          }

          setActiveAdRequest(null);
          req.onComplete(clickedSponsor);
        },
        onDismiss: () => {
          setActiveAdRequest(null);
          req.onDismiss?.();
        },
      });
    },
    [adConfig]
  );

  const handleBannerClick = useCallback(
    (levelId: number) => {
      const log: AdImpressionLog = {
        id: `bn_${Date.now()}`,
        timestamp: Date.now(),
        placement: 'banner_web_slot',
        format: 'banner',
        completed: true,
        clicked: true,
        estimatedRevenueUsd: adConfig.ecpmBannerUsd / 1000 + 0.01,
        levelId,
      };
      setAdLogs((prev) => [log, ...prev].slice(0, 100));
      soundEngine.playCoin();
    },
    [adConfig.ecpmBannerUsd]
  );

  const handleBuyOffer = useCallback(
    (offer: ShopOffer): { ok: boolean; message: string } => {
      if (offer.costType === 'coins' && profile.coins < offer.costAmount) {
        soundEngine.playInvalid();
        return { ok: false, message: `Không đủ Xu (cần ${offer.costAmount} Xu).` };
      }
      if (offer.costType === 'gems' && profile.gems < offer.costAmount) {
        soundEngine.playInvalid();
        return { ok: false, message: `Không đủ Ngọc (cần ${offer.costAmount} Ngọc).` };
      }

      soundEngine.playCoin();
      setProfile((prev) => ({
        ...prev,
        coins:
          prev.coins -
          (offer.costType === 'coins' ? offer.costAmount : 0) +
          (offer.grants.coins ?? 0),
        gems:
          prev.gems -
          (offer.costType === 'gems' ? offer.costAmount : 0) +
          (offer.grants.gems ?? 0),
        hearts: offer.grants.hearts ? Math.max(prev.hearts, offer.grants.hearts) : prev.hearts,
        boosters: {
          hammer: prev.boosters.hammer + (offer.grants.hammer ?? 0),
          shuffle: prev.boosters.shuffle + (offer.grants.shuffle ?? 0),
        },
      }));

      return { ok: true, message: `Đã nhận thành công: ${offer.name}!` };
    },
    [profile.coins, profile.gems]
  );

  const handleClaimMilestone = useCallback((milestoneId: string) => {
    const milestone = LIVEOPS_MILESTONES.find((m) => m.id === milestoneId);
    if (!milestone) return;
    soundEngine.playWin();
    setProfile((prev) => {
      if (prev.claimedMilestones.includes(milestoneId) || prev.liveOpsFlames < milestone.flamesRequired) {
        return prev;
      }
      return {
        ...prev,
        claimedMilestones: [...prev.claimedMilestones, milestoneId],
        coins: prev.coins + (milestone.rewardType === 'coins' ? milestone.amount : 0),
        gems: prev.gems + (milestone.rewardType === 'gems' ? milestone.amount : 0),
        boosters: {
          hammer: prev.boosters.hammer + (milestone.rewardType === 'hammer' ? milestone.amount : 0),
          shuffle: prev.boosters.shuffle + (milestone.rewardType === 'shuffle' ? milestone.amount : 0),
        },
      };
    });
  }, []);

  const handleClaimChapterChest = useCallback((chapterId: number) => {
    const ch = CHAPTERS.find((c) => c.id === chapterId);
    if (!ch) return;
    soundEngine.playWin();
    setProfile((prev) => {
      if (prev.claimedChapterChests.includes(chapterId)) return prev;
      return {
        ...prev,
        claimedChapterChests: [...prev.claimedChapterChests, chapterId],
        coins: prev.coins + ch.chestCoins,
        gems: prev.gems + ch.chestGems,
      };
    });
  }, []);

  const handleClaimQuest = useCallback((questId: string) => {
    const quest = DAILY_QUESTS.find((q) => q.id === questId);
    if (!quest) return;
    soundEngine.playCoin();
    setProfile((prev) => {
      if (prev.claimedQuests.includes(questId)) return prev;
      return {
        ...prev,
        claimedQuests: [...prev.claimedQuests, questId],
        coins: prev.coins + quest.rewardCoins,
        gems: prev.gems + quest.rewardGems,
      };
    });
  }, []);

  const handleSpinWheel = useCallback((usedAd: boolean): { label: string } => {
    const prizes = [
      { label: '+180 Xu Vàng', coins: 180 },
      { label: '+15 Ngọc Mặt Trời', gems: 15 },
      { label: '+2 Búa Phá Gốm', hammer: 2 },
      { label: '+2 Xáo Bàn Cờ', shuffle: 2 },
      { label: '+320 Xu & +1 Búa', coins: 320, hammer: 1 },
    ];
    const picked = prizes[Math.floor(Math.random() * prizes.length)];
    soundEngine.playWin();
    setProfile((prev) => ({
      ...prev,
      freeSpinsLeft: usedAd ? prev.freeSpinsLeft : Math.max(0, prev.freeSpinsLeft - 1),
      coins: prev.coins + (picked.coins ?? 0),
      gems: prev.gems + (picked.gems ?? 0),
      boosters: {
        hammer: prev.boosters.hammer + (picked.hammer ?? 0),
        shuffle: prev.boosters.shuffle + (picked.shuffle ?? 0),
      },
    }));
    return { label: picked.label };
  }, []);

  const handleRecordTelemetry = useCallback((entry: TelemetryEntry) => {
    setTelemetry((prev) => [entry, ...prev].slice(0, 80));
  }, []);

  return (
    <>
      {workspace === 'TITLE' && (
        <TitleScreen
          profile={profile}
          levels={levels}
          onStartPlay={handleStartPlay}
          onNavigate={setWorkspace}
          onToggleSound={handleToggleSound}
        />
      )}

      {workspace === 'MAP' && (
        <>
          <WorldMapView
            levels={levels}
            profile={profile}
            adConfig={adConfig}
            onSelectLevel={(id) => {
              setActiveLevelId(id);
              setWorkspace('PLAY');
            }}
            onClaimChapterChest={handleClaimChapterChest}
            onClaimQuest={handleClaimQuest}
            onSpinWheel={handleSpinWheel}
            onTriggerAdSpin={() =>
              handleTriggerAd({
                placement: 'rewarded_lucky_wheel',
                format: 'rewarded',
                rewardTitle: 'Quay Vòng Quay Lò Gốm Miễn Phí',
                rewardSubtitle: 'Xem trọn quảng cáo Web để quay nhận ngay Xu, Ngọc hoặc Booster.',
                levelId: activeLevelId,
                onComplete: () => {
                  handleSpinWheel(true);
                },
              })
            }
            onTriggerAdHeartRefill={() =>
              handleTriggerAd({
                placement: 'rewarded_heart_refill',
                format: 'rewarded',
                rewardTitle: 'Hồi +2 Tim Lò Lửa Miễn Phí',
                rewardSubtitle: 'Xem trọn quảng cáo Web để tiếp tục chuỗi 108 vòng chơi.',
                levelId: activeLevelId,
                onComplete: () => {
                  setProfile((prev) => ({
                    ...prev,
                    hearts: Math.min(prev.maxHearts, prev.hearts + 2),
                  }));
                  soundEngine.playCoin();
                },
              })
            }
            onBannerClick={handleBannerClick}
            onToggleSandboxUnlock={() =>
              setProfile((prev) => ({ ...prev, unlockAllSandbox: !prev.unlockAllSandbox }))
            }
            onOpenShop={() => setMapShopOpen(true)}
            onOpenLiveOps={() => setMapLiveOpsOpen(true)}
            onNavigate={setWorkspace}
          />
          {mapShopOpen && (
            <ShopModal
              profile={profile}
              onBuyOffer={handleBuyOffer}
              onClose={() => setMapShopOpen(false)}
            />
          )}
          {mapLiveOpsOpen && (
            <LiveOpsModal
              profile={profile}
              onClaimMilestone={handleClaimMilestone}
              onClose={() => setMapLiveOpsOpen(false)}
            />
          )}
        </>
      )}

      {workspace === 'PRESENTATION' && (
        <PresentationDeck
          levels={levels}
          economy={economy}
          telemetry={telemetry}
          onNavigate={setWorkspace}
          onJumpToLevel={(id) => {
            setActiveLevelId(id);
            setWorkspace('PLAY');
          }}
        />
      )}

      {workspace === 'BALANCING' && (
        <BalancingStudio
          levels={levels}
          economy={economy}
          adConfig={adConfig}
          adLogs={adLogs}
          telemetry={telemetry}
          onUpdateLevel={handleUpdateLevel}
          onResetLevels={handleResetLevels}
          onUpdateEconomy={handleUpdateEconomy}
          onResetEconomy={handleResetEconomy}
          onUpdateAdConfig={handleUpdateAdConfig}
          onResetAdConfig={handleResetAdConfig}
          onClearAdLogs={() => setAdLogs([])}
          onTriggerAd={handleTriggerAd}
          onSaveAndPlayCustomLevel={handleSaveAndPlayCustomLevel}
          onPlayLevel={(id) => {
            setActiveLevelId(id);
            setWorkspace('PLAY');
          }}
          onClearTelemetry={() => setTelemetry([])}
          onNavigate={setWorkspace}
        />
      )}

      {workspace === 'PLAY' && (
        <PlayableGame
          levels={levels}
          activeLevel={activeLevel}
          economy={economy}
          adConfig={adConfig}
          profile={profile}
          onSelectLevel={setActiveLevelId}
          onNavigate={setWorkspace}
          onToggleSound={handleToggleSound}
          onUpdateProfile={setProfile}
          onBuyOffer={handleBuyOffer}
          onClaimMilestone={handleClaimMilestone}
          onRecordTelemetry={handleRecordTelemetry}
          onTriggerAd={handleTriggerAd}
          onBannerClick={handleBannerClick}
        />
      )}

      {/* Global Web AdBreak Player Modal & Offline Indicator */}
      {activeAdRequest && (
        <WebAdPlayerModal request={activeAdRequest} adConfig={adConfig} />
      )}
      <OfflineIndicator />
    </>
  );
}
