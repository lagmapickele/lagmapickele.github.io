export type TileColor = 'cobalt' | 'amber' | 'jade' | 'cinnabar' | 'plum';

export type SpecialType = 'none' | 'line_h' | 'line_v' | 'bomb' | 'prism';

export type CellKind = 'tile' | 'crate' | 'void';

export interface BoardCell {
  id: string;
  row: number;
  col: number;
  kind: CellKind;
  color?: TileColor;
  special: SpecialType;
  crateHp: number; // 0 if not crate, 1 or 2 if crate
  hasSeal: boolean;
  sealLit: boolean;
  isNew?: boolean;
  justForged?: boolean;
}

export type ObjectiveKind = 'color' | 'crate' | 'seal';

export interface LevelObjective {
  kind: ObjectiveKind;
  color?: TileColor;
  target: number;
}

export type DifficultyBand = 'Onboarding' | 'Flow' | 'Challenge' | 'Hard Spike' | 'Relief' | 'Boss';

/**
 * Cell code in level layout template:
 * '.' = normal tile
 * 'X' = void (hole)
 * '1' = 1-HP clay crate
 * '2' = 2-HP reinforced clay crate
 * 'S' = normal tile over a gilded Sun-Seal
 * 'C' = 1-HP clay crate over a gilded Sun-Seal
 */
export type LayoutCellCode = '.' | 'X' | '1' | '2' | 'S' | 'C';

export interface ChapterMeta {
  id: number;
  name: string;
  themeSubtitle: string;
  startLevel: number;
  endLevel: number;
  mechanicHighlight: string;
  chestCoins: number;
  chestGems: number;
}

export interface LevelConfig {
  id: number;
  chapterId: number;
  name: string;
  subtitle: string;
  difficulty: DifficultyBand;
  gridSize: 6 | 7;
  colorCount: 4 | 5;
  moves: number;
  targetScore: number;
  starThresholds: [number, number, number];
  objectives: LevelObjective[];
  coinReward: number;
  expectedWinRate: number; // Percentage 0..100 for GD balancing sheet
  ftueTip?: string;
  layout: LayoutCellCode[][];
  isCustom?: boolean;
}

export interface EconomyConfig {
  startingCoins: number;
  startingGems: number;
  hammerCostCoins: number;
  shuffleCostCoins: number;
  extraMovesCostGems: number;
  heartRefillCostGems: number;
  starBonusCoins: number;
  liveOpsFlamePerPop: number;
}

export type AdPlacementType =
  | 'interstitial_transition'
  | 'rewarded_extra_moves'
  | 'rewarded_double_coins'
  | 'rewarded_free_booster'
  | 'rewarded_lucky_wheel'
  | 'rewarded_heart_refill'
  | 'banner_web_slot'
  | 'rectangle_sidebar_slot';

export interface AdConfig {
  enabled: boolean;
  interstitialEnabled: boolean;
  interstitialEveryNLevels: number;
  interstitialSkipAfterSec: number;
  rewardedDurationSec: number;
  bannerEnabled: boolean;
  rectangleAdEnabled: boolean;
  ecpmInterstitialUsd: number;
  ecpmRewardedUsd: number;
  ecpmBannerUsd: number;
  customSponsorName: string;
  customSponsorTagline: string;
  customSponsorUrl: string;
  adsenseClientId: string;
  adsenseBannerSlotId: string;
  adsenseRectSlotId: string;
}

export interface AdImpressionLog {
  id: string;
  timestamp: number;
  placement: AdPlacementType;
  format: 'interstitial' | 'rewarded' | 'banner';
  completed: boolean;
  clicked: boolean;
  estimatedRevenueUsd: number;
  levelId: number;
}

export interface LiveOpsMilestone {
  id: string;
  flamesRequired: number;
  label: string;
  rewardType: 'coins' | 'gems' | 'hammer' | 'shuffle';
  amount: number;
}

export interface DailyQuest {
  id: string;
  title: string;
  metric: 'tiles_popped' | 'specials_forged' | 'levels_won' | 'ads_watched';
  target: number;
  rewardCoins: number;
  rewardGems: number;
}

export interface ShopOffer {
  id: string;
  name: string;
  subtitle: string;
  category: 'boosters' | 'bundles' | 'currency';
  priceLabel: string;
  costType: 'coins' | 'gems' | 'simulated_iap';
  costAmount: number;
  grants: {
    coins?: number;
    gems?: number;
    hammer?: number;
    shuffle?: number;
    hearts?: number;
  };
  highlightTag?: string;
}

export interface LevelRecord {
  stars: number;
  bestScore: number;
}

export interface PlayerProfile {
  coins: number;
  gems: number;
  hearts: number;
  maxHearts: number;
  boosters: {
    hammer: number;
    shuffle: number;
  };
  completedLevels: Record<number, LevelRecord>;
  liveOpsFlames: number;
  claimedMilestones: string[];
  claimedChapterChests: number[];
  winStreak: number;
  bestWinStreak: number;
  levelsPlayedSinceAd: number;
  consecutiveLossesOnLevel: Record<number, number>;
  questProgress: {
    tiles_popped: number;
    specials_forged: number;
    levels_won: number;
    ads_watched: number;
  };
  claimedQuests: string[];
  freeSpinsLeft: number;
  unlockAllSandbox: boolean;
  soundEnabled: boolean;
}

export interface TelemetryEntry {
  id: string;
  timestamp: number;
  levelId: number;
  levelName: string;
  outcome: 'win' | 'loss' | 'quit';
  movesUsed: number;
  movesLeft: number;
  score: number;
  stars: number;
  specialsForged: number;
  chainsTriggered: number;
  boostersUsed: number;
  coinsEarned: number;
  coinsSpent: number;
  gemsSpent: number;
  adTriggered?: boolean;
}

export type AppWorkspace = 'TITLE' | 'MAP' | 'PLAY' | 'PRESENTATION' | 'BALANCING';
