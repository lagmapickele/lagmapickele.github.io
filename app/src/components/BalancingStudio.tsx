import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Download,
  Grid3X3,
  Play,
  RotateCcw,
  Table2,
  Trash2,
  Tv,
} from 'lucide-react';
import { CHAPTERS } from '../data/defaultConfig';
import {
  AdConfig,
  AdImpressionLog,
  AppWorkspace,
  EconomyConfig,
  LayoutCellCode,
  LevelConfig,
  LevelObjective,
  TelemetryEntry,
} from '../types/game';
import { StudioTopBar } from './StudioTopBar';
import { ActiveAdRequest } from './WebAdSystem';

interface BalancingStudioProps {
  levels: LevelConfig[];
  economy: EconomyConfig;
  adConfig: AdConfig;
  adLogs: AdImpressionLog[];
  telemetry: TelemetryEntry[];
  onUpdateLevel: (levelId: number, patch: Partial<LevelConfig>) => void;
  onResetLevels: () => void;
  onUpdateEconomy: (patch: Partial<EconomyConfig>) => void;
  onResetEconomy: () => void;
  onUpdateAdConfig: (patch: Partial<AdConfig>) => void;
  onResetAdConfig: () => void;
  onClearAdLogs: () => void;
  onTriggerAd: (req: ActiveAdRequest) => void;
  onSaveAndPlayCustomLevel: (customLevel: LevelConfig) => void;
  onPlayLevel: (levelId: number) => void;
  onClearTelemetry: () => void;
  onNavigate: (workspace: AppWorkspace) => void;
}

type StudioTab = 'sheet' | 'ads' | 'kpi' | 'editor' | 'telemetry';

const BRUSH_OPTIONS: { code: LayoutCellCode; label: string; short: string; cls: string }[] = [
  { code: '.', label: 'Ô Gốm Thường', short: '.', cls: 'bg-[#1D2736] text-[#C8C0B4] border-white/15' },
  { code: '1', label: 'Đất Sét 1-HP', short: '1HP', cls: 'bg-[#4A3A2E] text-amber-100 border-[#9C7B5E]' },
  { code: '2', label: 'Đất Nung 2-HP', short: '2HP', cls: 'bg-[#5C4433] text-amber-300 border-[#D4A373]' },
  { code: 'S', label: 'Ấn Ký Vàng', short: 'Seal', cls: 'bg-amber-500/20 text-amber-300 border-amber-400/60' },
  { code: 'C', label: 'Đất Sét + Ấn Ký', short: 'C+S', cls: 'bg-amber-900/50 text-amber-200 border-amber-400/70' },
  { code: 'X', label: 'Ô Trống (Void)', short: 'Void', cls: 'bg-[#090C11] text-[#66605A] border-white/5' },
];

export const BalancingStudio: React.FC<BalancingStudioProps> = ({
  levels,
  economy,
  adConfig,
  adLogs,
  telemetry,
  onUpdateLevel,
  onResetLevels,
  onUpdateEconomy,
  onResetEconomy,
  onUpdateAdConfig,
  onResetAdConfig,
  onClearAdLogs,
  onTriggerAd,
  onSaveAndPlayCustomLevel,
  onPlayLevel,
  onClearTelemetry,
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('ads');
  const [chapterFilter, setChapterFilter] = useState<number>(1); // 0 = All 108

  // KPI Cohort Simulator inputs
  const [dailyInstalls, setDailyInstalls] = useState<number>(2500);
  const [d1Ret, setD1Ret] = useState<number>(42);
  const [d7Ret, setD7Ret] = useState<number>(16);
  const [d30Ret, setD30Ret] = useState<number>(6);
  const [arpdau, setArpdau] = useState<number>(0.18);

  // Visual Level Editor state
  const [editorSize, setEditorSize] = useState<6 | 7>(6);
  const [editorColors, setEditorColors] = useState<4 | 5>(4);
  const [editorMoves, setEditorMoves] = useState<number>(18);
  const [editorName, setEditorName] = useState<string>('Màn Thiết Kế Riêng');
  const [brush, setBrush] = useState<LayoutCellCode>('1');
  const [editorGrid, setEditorGrid] = useState<LayoutCellCode[][]>(() =>
    Array.from({ length: 6 }, (_, r) =>
      Array.from({ length: 6 }, (_, c) => {
        if ((r === 2 || r === 3) && (c === 2 || c === 3)) return 'S';
        if ((r === 1 || r === 4) && (c === 1 || c === 4)) return '1';
        return '.';
      })
    )
  );

  const visibleLevels = useMemo(() => {
    if (chapterFilter === 0) return levels;
    return levels.filter((l) => l.chapterId === chapterFilter || l.isCustom);
  }, [levels, chapterFilter]);

  const handleResizeEditor = (nextSize: 6 | 7) => {
    setEditorSize(nextSize);
    setEditorGrid(
      Array.from({ length: nextSize }, (_, r) =>
        Array.from({ length: nextSize }, (_, c) => editorGrid[r]?.[c] ?? '.')
      )
    );
  };

  const handlePaintCell = (r: number, c: number) => {
    setEditorGrid((prev) =>
      prev.map((row, rr) => row.map((cell, cc) => (rr === r && cc === c ? brush : cell)))
    );
  };

  const editorCounts = useMemo(() => {
    let crates = 0;
    let seals = 0;
    let playable = 0;
    editorGrid.forEach((row) =>
      row.forEach((cell) => {
        if (cell === '1' || cell === '2' || cell === 'C') crates += 1;
        if (cell === 'S' || cell === 'C') seals += 1;
        if (cell !== 'X') playable += 1;
      })
    );
    return { crates, seals, playable };
  }, [editorGrid]);

  const handleLaunchCustomLevel = () => {
    const objectives: LevelObjective[] = [];
    if (editorCounts.crates > 0) objectives.push({ kind: 'crate', target: editorCounts.crates });
    if (editorCounts.seals > 0) objectives.push({ kind: 'seal', target: editorCounts.seals });
    if (objectives.length === 0) {
      objectives.push({ kind: 'color', color: 'cobalt', target: 20 });
      objectives.push({ kind: 'color', color: 'amber', target: 20 });
    }

    const customLevel: LevelConfig = {
      id: 999,
      chapterId: 1,
      name: editorName.trim() || 'Màn Thiết Kế Riêng',
      subtitle: 'Custom Level Editor Prototype',
      difficulty: 'Challenge',
      gridSize: editorSize,
      colorCount: editorColors,
      moves: editorMoves,
      targetScore: 2200,
      starThresholds: [2200, 3800, 5600],
      objectives,
      coinReward: 150,
      expectedWinRate: 65,
      ftueTip: 'Đang kiểm thử màn chơi được tạo trực tiếp từ Visual Level Editor.',
      layout: editorGrid,
      isCustom: true,
    };
    onSaveAndPlayCustomLevel(customLevel);
  };

  // Export all 108 levels to CSV
  const handleExportCsv = () => {
    const headers = [
      'Level_ID',
      'Chapter',
      'Name',
      'Difficulty',
      'Grid_Size',
      'Color_Count',
      'Moves',
      'Target_Score',
      'Coin_Reward',
      'Expected_Win_Rate_Pct',
      'Objectives',
    ];
    const rows = levels.map((l) => [
      l.id,
      l.chapterId,
      `"${l.name}"`,
      l.difficulty,
      `${l.gridSize}x${l.gridSize}`,
      l.colorCount,
      l.moves,
      l.targetScore,
      l.coinReward,
      l.expectedWinRate,
      `"${l.objectives.map((o) => `${o.kind}:${o.color ?? ''}=${o.target}`).join('; ')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sunstone_108_levels_balance_sheet.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Web Ad Analytics Aggregations
  const adMetrics = useMemo(() => {
    const totalImpressions = adLogs.length;
    const rewardedCount = adLogs.filter((l) => l.format === 'rewarded' && l.completed).length;
    const interstitialCount = adLogs.filter((l) => l.format === 'interstitial').length;
    const bannerClicks = adLogs.filter((l) => l.format === 'banner' || l.clicked).length;
    const totalRevUsd = adLogs.reduce((s, l) => s + l.estimatedRevenueUsd, 0);
    const blendedEcpm = totalImpressions > 0 ? (totalRevUsd / totalImpressions) * 1000 : 0;
    return {
      totalImpressions,
      rewardedCount,
      interstitialCount,
      bannerClicks,
      totalRevUsd,
      blendedEcpm,
    };
  }, [adLogs]);

  // 30-day Cohort DAU & Revenue projection
  const projection = useMemo(() => {
    const days = Array.from({ length: 30 }, (_, idx) => idx + 1);
    const r1 = d1Ret / 100;
    const r7 = Math.min(r1, d7Ret / 100);
    const r30 = Math.min(r7, d30Ret / 100);

    const retentionAtDay = (dayOffset: number): number => {
      if (dayOffset === 0) return 1;
      if (dayOffset === 1) return r1;
      if (dayOffset <= 7) {
        const t = (Math.log(dayOffset) - Math.log(1)) / (Math.log(7) - Math.log(1));
        return r1 * Math.pow(Math.max(0.01, r7 / Math.max(0.01, r1)), t);
      }
      const t = (Math.log(dayOffset) - Math.log(7)) / (Math.log(30) - Math.log(7));
      return r7 * Math.pow(Math.max(0.01, r30 / Math.max(0.01, r7)), t);
    };

    let cumulativeRev = 0;
    const series = days.map((day) => {
      let active = 0;
      for (let age = 0; age < day; age++) {
        active += dailyInstalls * retentionAtDay(age);
      }
      const dailyRev = active * arpdau;
      cumulativeRev += dailyRev;
      return { day, dau: Math.round(active), dailyRev, cumulativeRev };
    });

    const day30 = series[series.length - 1];
    const avgLevelReward =
      levels.reduce((s, l) => s + l.coinReward + 2 * economy.starBonusCoins, 0) /
      Math.max(1, levels.length);
    const avgBoosterSink = (economy.hammerCostCoins + economy.shuffleCostCoins) / 2;
    const levelsPerBooster = avgBoosterSink / Math.max(1, avgLevelReward);

    return { series, day30, avgLevelReward, avgBoosterSink, levelsPerBooster };
  }, [arpdau, d1Ret, d30Ret, d7Ret, dailyInstalls, economy, levels]);

  const maxDau = Math.max(1, ...projection.series.map((s) => s.dau));
  const dauW = 540;
  const dauH = 180;
  const dauPath = projection.series
    .map((pt, i) => {
      const x = 36 + (i / 29) * (dauW - 52);
      const y = dauH - 24 - (pt.dau / maxDau) * (dauH - 40);
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="min-h-screen w-full bg-[#0D1219] text-[#F3EFE6] flex flex-col">
      <StudioTopBar activeWorkspace="BALANCING" onNavigate={onNavigate} />

      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Workspace Header + Segmented Mode Tabs */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs text-amber-400 font-medium">
              Game Designer &amp; Web Ad Operations Workbench · 108 Levels Synced Live
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F7F3EA] mt-1">
              Cân Bằng 108 Vòng, Cấu Hình Web Ads &amp; Level Editor
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#141B24] border border-white/10 rounded-xl">
            {(
              [
                { id: 'ads', label: `Web Ads (${adLogs.length})`, icon: Tv },
                { id: 'sheet', label: '108-Level Sheet', icon: Table2 },
                { id: 'kpi', label: 'Economy & KPI', icon: BarChart3 },
                { id: 'editor', label: 'Level Editor', icon: Grid3X3 },
                { id: 'telemetry', label: `Telemetry (${telemetry.length})`, icon: Activity },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-amber-400 text-[#12161E] font-semibold'
                      : 'text-[#C8C0B4] hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 0: WEB AD TRIGGER ENGINE & MONETIZATION CONSOLE */}
        {activeTab === 'ads' && (
          <div className="space-y-6">
            {/* KPI Summary Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 bg-[#141B24] border border-white/10 rounded-xl">
                <p className="text-xs text-[#A8A095]">Web Ad Impressions</p>
                <p className="text-2xl font-bold font-mono-num text-[#F7F3EA] mt-1">
                  {adMetrics.totalImpressions}
                </p>
                <p className="text-[11px] text-[#8E877D] mt-1">
                  Rewarded: {adMetrics.rewardedCount} · Interstitial: {adMetrics.interstitialCount}
                </p>
              </div>
              <div className="p-5 bg-[#141B24] border border-white/10 rounded-xl">
                <p className="text-xs text-[#A8A095]">Banner &amp; Sponsor Clicks</p>
                <p className="text-2xl font-bold font-mono-num text-amber-300 mt-1">
                  {adMetrics.bannerClicks}
                </p>
                <p className="text-[11px] text-[#8E877D] mt-1">Web Partner Click-Throughs</p>
              </div>
              <div className="p-5 bg-[#141B24] border border-white/10 rounded-xl">
                <p className="text-xs text-[#A8A095]">Blended eCPM</p>
                <p className="text-2xl font-bold font-mono-num text-[#F7F3EA] mt-1">
                  ${adMetrics.blendedEcpm.toFixed(2)}
                </p>
                <p className="text-[11px] text-[#8E877D] mt-1">
                  Rewarded ${adConfig.ecpmRewardedUsd.toFixed(0)} · Inter ${adConfig.ecpmInterstitialUsd.toFixed(1)}
                </p>
              </div>
              <div className="p-5 bg-[#141B24] border border-white/10 rounded-xl">
                <p className="text-xs text-[#A8A095]">Session Ad Revenue (Est.)</p>
                <p className="text-2xl font-bold font-mono-num text-emerald-400 mt-1">
                  ${adMetrics.totalRevUsd.toFixed(4)}
                </p>
                <p className="text-[11px] text-[#8E877D] mt-1">Projected / 1k DAU: ${(adMetrics.totalRevUsd * 1000).toFixed(2)}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left: Live Web Ad Trigger Rules & Custom Sponsor Hook */}
              <div className="lg:col-span-5 p-5 bg-[#141B24] border border-white/10 rounded-xl space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#F7F3EA]">Cấu Hình Trigger Quảng Cáo Web</h2>
                  <button
                    type="button"
                    onClick={onResetAdConfig}
                    className="text-xs text-[#A8A095] hover:text-white cursor-pointer"
                  >
                    Reset
                  </button>
                </div>

                <div className="space-y-3 text-xs">
                  <label className="flex items-center justify-between gap-3 p-3 bg-[#18202C] rounded-lg cursor-pointer">
                    <span>Bật Interstitial chuyển màn (sau Vòng 2)</span>
                    <input
                      type="checkbox"
                      checked={adConfig.interstitialEnabled}
                      onChange={(e) => onUpdateAdConfig({ interstitialEnabled: e.target.checked })}
                      className="accent-amber-400 w-4 h-4"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3 p-3 bg-[#18202C] rounded-lg cursor-pointer">
                    <span>Bật thanh Web Banner Ad (728×90) đáy màn</span>
                    <input
                      type="checkbox"
                      checked={adConfig.bannerEnabled}
                      onChange={(e) => onUpdateAdConfig({ bannerEnabled: e.target.checked })}
                      className="accent-amber-400 w-4 h-4"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3 p-3 bg-[#18202C] rounded-lg cursor-pointer">
                    <span>Bật khung Sidebar AdSpace (300×250) trên Desktop</span>
                    <input
                      type="checkbox"
                      checked={adConfig.rectangleAdEnabled}
                      onChange={(e) => onUpdateAdConfig({ rectangleAdEnabled: e.target.checked })}
                      className="accent-amber-400 w-4 h-4"
                    />
                  </label>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between">
                      <span className="text-[#C8C0B4]">Tần suất Interstitial (mỗi N vòng)</span>
                      <span className="font-mono-num text-amber-300 font-semibold">
                        Mỗi {adConfig.interstitialEveryNLevels} vòng
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={5}
                      step={1}
                      value={adConfig.interstitialEveryNLevels}
                      onChange={(e) =>
                        onUpdateAdConfig({ interstitialEveryNLevels: Number(e.target.value) })
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-[#C8C0B4]">Thời lượng Rewarded Web Ad</span>
                      <span className="font-mono-num text-amber-300 font-semibold">
                        {adConfig.rewardedDurationSec}s
                      </span>
                    </div>
                    <input
                      type="range"
                      min={3}
                      max={8}
                      step={1}
                      value={adConfig.rewardedDurationSec}
                      onChange={(e) =>
                        onUpdateAdConfig({ rewardedDurationSec: Number(e.target.value) })
                      }
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>

                  <div className="pt-2 border-t border-white/10 space-y-2.5">
                    <p className="font-semibold text-amber-300">Google AdSense Live Monetization (Open Access)</p>
                    <div>
                      <label className="block text-[#A8A095] mb-1">AdSense Publisher ID (ca-pub-...)</label>
                      <input
                        type="text"
                        placeholder="ca-pub-1234567890123456"
                        value={adConfig.adsenseClientId}
                        onChange={(e) => onUpdateAdConfig({ adsenseClientId: e.target.value })}
                        className="w-full px-3 py-2 bg-[#0D1219] border border-white/15 rounded-lg text-[#F7F3EA] font-mono-num"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[#A8A095] mb-1">Banner Slot ID (728×90)</label>
                        <input
                          type="text"
                          placeholder="1234567890"
                          value={adConfig.adsenseBannerSlotId}
                          onChange={(e) => onUpdateAdConfig({ adsenseBannerSlotId: e.target.value })}
                          className="w-full px-3 py-2 bg-[#0D1219] border border-white/15 rounded-lg text-[#F7F3EA] font-mono-num"
                        />
                      </div>
                      <div>
                        <label className="block text-[#A8A095] mb-1">Sidebar Slot ID (300×250)</label>
                        <input
                          type="text"
                          placeholder="0987654321"
                          value={adConfig.adsenseRectSlotId}
                          onChange={(e) => onUpdateAdConfig({ adsenseRectSlotId: e.target.value })}
                          className="w-full px-3 py-2 bg-[#0D1219] border border-white/15 rounded-lg text-[#F7F3EA] font-mono-num"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/10 space-y-2.5">
                    <p className="font-semibold text-[#F7F3EA]">Fallback Direct Sponsor (khi chưa gắn AdSense)</p>
                    <div>
                      <label className="block text-[#A8A095] mb-1">Tên thương hiệu quảng cáo</label>
                      <input
                        type="text"
                        value={adConfig.customSponsorName}
                        onChange={(e) => onUpdateAdConfig({ customSponsorName: e.target.value })}
                        className="w-full px-3 py-2 bg-[#0D1219] border border-white/15 rounded-lg text-[#F7F3EA]"
                      />
                    </div>
                    <div>
                      <label className="block text-[#A8A095] mb-1">Thông điệp hiển thị</label>
                      <input
                        type="text"
                        value={adConfig.customSponsorTagline}
                        onChange={(e) => onUpdateAdConfig({ customSponsorTagline: e.target.value })}
                        className="w-full px-3 py-2 bg-[#0D1219] border border-white/15 rounded-lg text-[#F7F3EA]"
                      />
                    </div>
                    <div>
                      <label className="block text-[#A8A095] mb-1">Landing URL Web quảng cáo</label>
                      <input
                        type="text"
                        value={adConfig.customSponsorUrl}
                        onChange={(e) => onUpdateAdConfig({ customSponsorUrl: e.target.value })}
                        className="w-full px-3 py-2 bg-[#0D1219] border border-white/15 rounded-lg text-amber-300 font-mono-num"
                      />
                    </div>
                  </div>
                </div>

                {/* Live Test Ad Triggers */}
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onTriggerAd({
                        placement: 'interstitial_transition',
                        format: 'interstitial',
                        rewardTitle: 'Kiểm thử Interstitial Web Ad',
                        rewardSubtitle: 'Mô phỏng quảng cáo chuyển màn giữa 2 vòng chơi.',
                        levelId: 1,
                        onComplete: () => {},
                      })
                    }
                    className="flex-1 px-3 py-2 text-xs font-medium bg-[#18202C] hover:bg-[#222D3D] border border-white/12 rounded-lg text-[#F7F3EA] cursor-pointer"
                  >
                    Test Interstitial
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onTriggerAd({
                        placement: 'rewarded_free_booster',
                        format: 'rewarded',
                        rewardTitle: 'Kiểm thử Rewarded Video Web Ad',
                        rewardSubtitle: 'Hoàn tất đếm ngược để xác nhận callback cộng thưởng.',
                        levelId: 1,
                        onComplete: () => {},
                      })
                    }
                    className="flex-1 px-3 py-2 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#12161E] rounded-lg cursor-pointer"
                  >
                    Test Rewarded Ad
                  </button>
                </div>
              </div>

              {/* Right: Live Ad Impression Log & Hook Map */}
              <div className="lg:col-span-7 space-y-4">
                <div className="p-5 bg-[#141B24] border border-white/10 rounded-xl space-y-3">
                  <h3 className="text-sm font-semibold text-[#F7F3EA]">
                    6 Điểm Kích Hoạt Quảng Cáo Liên Tục Trong Vòng Lặp Web App
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#C8C0B4]">
                    <div className="p-3 bg-[#18202C] rounded-lg">
                      <p className="font-semibold text-amber-300">1. Interstitial Chuyển Vòng</p>
                      <p className="mt-0.5 text-[#A8A095]">Tự động kích hoạt sau mỗi {adConfig.interstitialEveryNLevels} vòng chơi hoàn thành.</p>
                    </div>
                    <div className="p-3 bg-[#18202C] rounded-lg">
                      <p className="font-semibold text-amber-300">2. Victory ×2 Xu &amp; Tia Lửa</p>
                      <p className="mt-0.5 text-[#A8A095]">CTA nhân đôi thưởng ngay trên màn Victory — CTR cao nhất dòng Casual.</p>
                    </div>
                    <div className="p-3 bg-[#18202C] rounded-lg">
                      <p className="font-semibold text-amber-300">3. Cứu Chuỗi Thắng (+3 Lượt)</p>
                      <p className="mt-0.5 text-[#A8A095]">Khi hết lượt ở điểm Near-Miss, giữ nguyên Chuỗi Thắng bằng Rewarded Ad.</p>
                    </div>
                    <div className="p-3 bg-[#18202C] rounded-lg">
                      <p className="font-semibold text-amber-300">4. Nhận Búa / Xáo Miễn Phí</p>
                      <p className="mt-0.5 text-[#A8A095]">Mở khóa Booster ngay trong trận khi hết Xu hoặc gặp màn Hard Spike / Boss.</p>
                    </div>
                    <div className="p-3 bg-[#18202C] rounded-lg">
                      <p className="font-semibold text-amber-300">5. Vòng Quay May Mắn &amp; Hồi Tim</p>
                      <p className="mt-0.5 text-[#A8A095]">Quay thêm tại Bản đồ 108 vòng và hồi +2 Tim bằng Web Video Ad.</p>
                    </div>
                    <div className="p-3 bg-[#18202C] rounded-lg">
                      <p className="font-semibold text-amber-300">6. Persistent Web Banner (728×90)</p>
                      <p className="mt-0.5 text-[#A8A095]">Thanh quảng cáo đối tác Web đáy màn không che bàn cờ, xoay creative tự động.</p>
                    </div>
                  </div>
                </div>

                <div className="bg-[#141B24] border border-white/10 rounded-xl overflow-hidden">
                  <div className="px-5 py-3.5 bg-[#10161E] border-b border-white/10 flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-[#F7F3EA]">Nhật Ký Trigger Quảng Cáo Trực Tiếp</h3>
                    {adLogs.length > 0 && (
                      <button
                        type="button"
                        onClick={onClearAdLogs}
                        className="text-xs text-rose-300 hover:text-rose-200 cursor-pointer"
                      >
                        Xóa log
                      </button>
                    )}
                  </div>
                  {adLogs.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#8E877D]">
                      Chưa có sự kiện quảng cáo nào. Bấm "Test Rewarded Ad" bên trái hoặc chơi 2 vòng để xem log tự ghi nhận.
                    </div>
                  ) : (
                    <div className="overflow-x-auto max-h-[260px] overflow-y-auto">
                      <table className="w-full text-left text-xs font-mono-num">
                        <thead className="bg-[#10161E]/60 text-[#A8A095] border-b border-white/10">
                          <tr>
                            <th className="py-2.5 px-4 font-sans font-medium">Placement</th>
                            <th className="py-2.5 px-4 font-sans font-medium">Định dạng</th>
                            <th className="py-2.5 px-4 font-sans font-medium">Vòng</th>
                            <th className="py-2.5 px-4 font-sans font-medium">Click</th>
                            <th className="py-2.5 px-4 font-sans font-medium text-right">Est. Rev</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/8">
                          {adLogs.map((log) => (
                            <tr key={log.id}>
                              <td className="py-2.5 px-4 text-[#F7F3EA]">{log.placement}</td>
                              <td className="py-2.5 px-4 text-amber-300">{log.format}</td>
                              <td className="py-2.5 px-4 text-[#C8C0B4]">Lv.{log.levelId}</td>
                              <td className="py-2.5 px-4 text-[#C8C0B4]">{log.clicked ? 'Yes' : '—'}</td>
                              <td className="py-2.5 px-4 text-right text-emerald-400">
                                ${log.estimatedRevenueUsd.toFixed(4)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: EXCEL / GOOGLE SHEETS LIVE 108-LEVEL BALANCE TABLE */}
        {activeTab === 'sheet' && (
          <section className="bg-[#141B24] border border-white/10 rounded-xl overflow-hidden">
            <div className="px-5 py-4 bg-[#10161E] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#F7F3EA]">
                  108-Level Balancing Spreadsheet — Chỉnh trực tiếp vào Web App
                </h2>
                <p className="text-xs text-[#A8A095] mt-0.5">
                  Lọc theo từng Chương (1–11) hoặc xem toàn bộ 108 vòng để chỉnh số lượt, số màu, thưởng Xu và xuất CSV.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter spreadsheet by chapter"
                  value={chapterFilter}
                  onChange={(e) => setChapterFilter(Number(e.target.value))}
                  className="px-3 py-2 text-xs bg-[#18202C] border border-white/12 rounded-lg text-[#F7F3EA]"
                >
                  <option value={0}>Tất cả ({levels.length} vòng)</option>
                  {CHAPTERS.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.name} (Lv.{ch.startLevel}–{ch.endLevel})
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#18202C] hover:bg-[#222D3D] border border-white/10 rounded-lg text-[#F3EFE6] cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 text-amber-400" />
                  <span>Export 108 CSV</span>
                </button>
                <button
                  type="button"
                  onClick={onResetLevels}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#18202C] hover:bg-[#222D3D] border border-white/10 rounded-lg text-[#C8C0B4] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 z-10 bg-[#10161E] text-[#A8A095] border-b border-white/10">
                  <tr>
                    <th className="py-3 px-4 font-medium">Màn</th>
                    <th className="py-3 px-4 font-medium">Pacing</th>
                    <th className="py-3 px-4 font-medium">Bàn</th>
                    <th className="py-3 px-4 font-medium">Số màu</th>
                    <th className="py-3 px-4 font-medium">Lượt</th>
                    <th className="py-3 px-4 font-medium">Điểm 1★</th>
                    <th className="py-3 px-4 font-medium">Thưởng Xu</th>
                    <th className="py-3 px-4 font-medium">Win %</th>
                    <th className="py-3 px-4 font-medium">Diff.</th>
                    <th className="py-3 px-4 font-medium text-right">Playtest</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/8 font-mono-num">
                  {visibleLevels.map((lvl) => {
                    const totalObjUnits = lvl.objectives.reduce((s, o) => s + o.target, 0);
                    const diffIndex = (
                      (totalObjUnits * (lvl.colorCount === 5 ? 1.28 : 1)) /
                      Math.max(1, lvl.moves)
                    ).toFixed(2);
                    return (
                      <tr key={lvl.id} className="hover:bg-white/[0.02]">
                        <td className="py-2.5 px-4 font-sans">
                          <p className="font-semibold text-[#F7F3EA]">
                            {lvl.isCustom ? 'Custom' : `Lv.${lvl.id}`} · {lvl.name}
                          </p>
                          <p className="text-[11px] text-[#8E877D]">
                            Ch.{lvl.chapterId} ·{' '}
                            {lvl.objectives
                              .map((o) =>
                                o.kind === 'color'
                                  ? `${o.target} ${o.color}`
                                  : o.kind === 'crate'
                                  ? `${o.target} crates`
                                  : `${o.target} seals`
                              )
                              .join(' · ')}
                          </p>
                        </td>
                        <td className="py-2.5 px-4 font-sans text-[#C8C0B4]">{lvl.difficulty}</td>
                        <td className="py-2.5 px-4 text-[#C8C0B4]">
                          {lvl.gridSize}×{lvl.gridSize}
                        </td>
                        <td className="py-2.5 px-4">
                          <select
                            aria-label={`Color count level ${lvl.id}`}
                            value={lvl.colorCount}
                            onChange={(e) =>
                              onUpdateLevel(lvl.id, { colorCount: Number(e.target.value) as 4 | 5 })
                            }
                            className="bg-[#0D1219] border border-white/15 rounded px-2 py-1 text-xs text-[#F3EFE6]"
                          >
                            <option value={4}>4 màu</option>
                            <option value={5}>5 màu</option>
                          </select>
                        </td>
                        <td className="py-2.5 px-4">
                          <input
                            type="number"
                            min={6}
                            max={40}
                            aria-label={`Moves level ${lvl.id}`}
                            value={lvl.moves}
                            onChange={(e) =>
                              onUpdateLevel(lvl.id, {
                                moves: Math.max(6, Math.min(40, Number(e.target.value) || 10)),
                              })
                            }
                            className="w-16 bg-[#0D1219] border border-white/15 rounded px-2 py-1 text-xs text-[#F7F3EA]"
                          />
                        </td>
                        <td className="py-2.5 px-4">
                          <input
                            type="number"
                            step={100}
                            min={500}
                            max={20000}
                            aria-label={`Target score level ${lvl.id}`}
                            value={lvl.targetScore}
                            onChange={(e) => {
                              const base = Math.max(500, Number(e.target.value) || 1000);
                              onUpdateLevel(lvl.id, {
                                targetScore: base,
                                starThresholds: [base, Math.round(base * 1.6), Math.round(base * 2.3)],
                              });
                            }}
                            className="w-20 bg-[#0D1219] border border-white/15 rounded px-2 py-1 text-xs text-[#F7F3EA]"
                          />
                        </td>
                        <td className="py-2.5 px-4">
                          <input
                            type="number"
                            step={10}
                            min={20}
                            max={2000}
                            aria-label={`Coin reward level ${lvl.id}`}
                            value={lvl.coinReward}
                            onChange={(e) =>
                              onUpdateLevel(lvl.id, {
                                coinReward: Math.max(20, Number(e.target.value) || 80),
                              })
                            }
                            className="w-18 bg-[#0D1219] border border-white/15 rounded px-2 py-1 text-xs text-amber-300"
                          />
                        </td>
                        <td className="py-2.5 px-4">
                          <input
                            type="number"
                            min={10}
                            max={99}
                            aria-label={`Expected win rate level ${lvl.id}`}
                            value={lvl.expectedWinRate}
                            onChange={(e) =>
                              onUpdateLevel(lvl.id, {
                                expectedWinRate: Math.max(10, Math.min(99, Number(e.target.value) || 50)),
                              })
                            }
                            className="w-16 bg-[#0D1219] border border-white/15 rounded px-2 py-1 text-xs text-[#F7F3EA]"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-amber-300">{diffIndex}</td>
                        <td className="py-2.5 px-4 text-right font-sans">
                          <button
                            type="button"
                            onClick={() => onPlayLevel(lvl.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#12161E] rounded-md cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>Play</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 2: F2P ECONOMY & 30-DAY KPI SIMULATOR */}
        {activeTab === 'kpi' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-6">
              <div className="p-5 bg-[#141B24] border border-white/10 rounded-xl space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#F7F3EA]">Thông Số Kinh Tế F2P (Live Sync)</h2>
                  <button
                    type="button"
                    onClick={onResetEconomy}
                    className="text-xs text-[#A8A095] hover:text-white cursor-pointer"
                  >
                    Reset
                  </button>
                </div>

                {[
                  { label: 'Giá Búa Phá Gốm (Xu)', key: 'hammerCostCoins' as const, min: 50, max: 400, step: 10 },
                  { label: 'Giá Xáo Bàn Cờ (Xu)', key: 'shuffleCostCoins' as const, min: 50, max: 350, step: 10 },
                  { label: 'Giá +5 Lượt Near-Miss (Ngọc)', key: 'extraMovesCostGems' as const, min: 5, max: 40, step: 1 },
                  { label: 'Thưởng Xu mỗi Sao', key: 'starBonusCoins' as const, min: 10, max: 100, step: 5 },
                ].map((ctrl) => (
                  <div key={ctrl.key} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#C8C0B4]">{ctrl.label}</span>
                      <span className="font-mono-num text-amber-300 font-semibold">{economy[ctrl.key]}</span>
                    </div>
                    <input
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      step={ctrl.step}
                      value={economy[ctrl.key]}
                      onChange={(e) => onUpdateEconomy({ [ctrl.key]: Number(e.target.value) })}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                ))}

                <div className="pt-3 border-t border-white/10 text-xs space-y-1">
                  <div className="flex justify-between font-mono-num">
                    <span className="text-[#A8A095]">Thu nhập trung bình / vòng (2★)</span>
                    <span className="text-[#F7F3EA]">{Math.round(projection.avgLevelReward)} Xu</span>
                  </div>
                  <div className="flex justify-between font-mono-num">
                    <span className="text-[#A8A095]">Số vòng cần thắng để mua 1 Booster</span>
                    <span className="text-amber-300 font-semibold">{projection.levelsPerBooster.toFixed(2)} vòng</span>
                  </div>
                </div>
              </div>

              <div className="p-5 bg-[#141B24] border border-white/10 rounded-xl space-y-4">
                <h2 className="text-sm font-semibold text-[#F7F3EA]">Giả Lập Chỉ Số UA &amp; Retention</h2>

                {[
                  { label: 'Daily New Installs (UA)', val: dailyInstalls, set: setDailyInstalls, min: 500, max: 10000, step: 250, unit: '' },
                  { label: 'D1 Retention (%)', val: d1Ret, set: setD1Ret, min: 20, max: 60, step: 1, unit: '%' },
                  { label: 'D7 Retention (%)', val: d7Ret, set: setD7Ret, min: 5, max: 35, step: 1, unit: '%' },
                  { label: 'D30 Retention (%)', val: d30Ret, set: setD30Ret, min: 1, max: 18, step: 1, unit: '%' },
                ].map((s) => (
                  <div key={s.label} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#C8C0B4]">{s.label}</span>
                      <span className="font-mono-num text-[#F7F3EA] font-semibold">
                        {s.val.toLocaleString()}
                        {s.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={s.min}
                      max={s.max}
                      step={s.step}
                      value={s.val}
                      onChange={(e) => s.set(Number(e.target.value))}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </div>
                ))}

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#C8C0B4]">ARPDAU (Web Ads + IAP)</span>
                    <span className="font-mono-num text-emerald-400 font-semibold">${arpdau.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={0.6}
                    step={0.01}
                    value={arpdau}
                    onChange={(e) => setArpdau(Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 bg-[#141B24] border border-white/10 rounded-xl">
                  <p className="text-xs text-[#A8A095]">Projected Day-30 DAU</p>
                  <p className="text-2xl font-bold font-mono-num text-[#F7F3EA] mt-1">
                    {projection.day30.dau.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-[#8E877D] mt-1">Active users on Day 30</p>
                </div>
                <div className="p-5 bg-[#141B24] border border-white/10 rounded-xl">
                  <p className="text-xs text-[#A8A095]">Day-30 Daily Revenue</p>
                  <p className="text-2xl font-bold font-mono-num text-amber-300 mt-1">
                    ${Math.round(projection.day30.dailyRev).toLocaleString()}
                  </p>
                  <p className="text-[11px] text-[#8E877D] mt-1">DAU × ARPDAU (${arpdau.toFixed(2)})</p>
                </div>
                <div className="p-5 bg-[#141B24] border border-white/10 rounded-xl">
                  <p className="text-xs text-[#A8A095]">30-Day Cumulative Rev</p>
                  <p className="text-2xl font-bold font-mono-num text-emerald-400 mt-1">
                    ${Math.round(projection.day30.cumulativeRev).toLocaleString()}
                  </p>
                  <p className="text-[11px] text-[#8E877D] mt-1">First-month web gross</p>
                </div>
              </div>

              <div className="p-5 bg-[#141B24] border border-white/10 rounded-xl space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <h3 className="font-semibold text-[#F7F3EA]">Biểu Đồ Tăng Trưởng DAU Trong 30 Ngày (Cohort Stacking)</h3>
                  <span className="font-mono-num text-[#A8A095]">Day 1 → Day 30</span>
                </div>

                <svg viewBox={`0 0 ${dauW} ${dauH}`} className="w-full h-auto" role="img" aria-label="30-day DAU growth chart">
                  {[0.25, 0.5, 0.75, 1].map((ratio) => {
                    const y = dauH - 24 - ratio * (dauH - 40);
                    return (
                      <g key={ratio}>
                        <line x1={36} y1={y} x2={dauW - 16} y2={y} stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                        <text x={4} y={y + 3} fill="#8E877D" fontSize="9" className="font-mono-num">
                          {Math.round((maxDau * ratio) / 1000)}k
                        </text>
                      </g>
                    );
                  })}
                  <path d={dauPath} fill="none" stroke="#F59E0B" strokeWidth="2.5" />
                  {[1, 7, 15, 22, 30].map((d) => {
                    const x = 36 + ((d - 1) / 29) * (dauW - 52);
                    return (
                      <text key={d} x={x} y={dauH - 6} textAnchor="middle" fill="#A8A095" fontSize="10" className="font-mono-num">
                        D{d}
                      </text>
                    );
                  })}
                </svg>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: VISUAL LEVEL EDITOR */}
        {activeTab === 'editor' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 p-5 bg-[#141B24] border border-white/10 rounded-xl space-y-5">
              <div>
                <h2 className="text-sm font-semibold text-[#F7F3EA]">Công Cụ Thiết Kế Màn (Level Editor)</h2>
                <p className="text-xs text-[#A8A095] mt-1">
                  Chọn loại ô rồi tô trực tiếp lên lưới bên phải để dựng layout chướng ngại vật, sau đó bấm Playtest.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block text-[#A8A095] mb-1">Tên màn chơi</label>
                  <input
                    type="text"
                    value={editorName}
                    onChange={(e) => setEditorName(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0D1219] border border-white/15 rounded-lg text-[#F7F3EA]"
                  />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[#A8A095] mb-1">Kích thước</label>
                    <select
                      value={editorSize}
                      onChange={(e) => handleResizeEditor(Number(e.target.value) as 6 | 7)}
                      className="w-full px-2.5 py-2 bg-[#0D1219] border border-white/15 rounded-lg text-[#F7F3EA]"
                    >
                      <option value={6}>6×6</option>
                      <option value={7}>7×7</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#A8A095] mb-1">Số màu</label>
                    <select
                      value={editorColors}
                      onChange={(e) => setEditorColors(Number(e.target.value) as 4 | 5)}
                      className="w-full px-2.5 py-2 bg-[#0D1219] border border-white/15 rounded-lg text-[#F7F3EA]"
                    >
                      <option value={4}>4 màu</option>
                      <option value={5}>5 màu</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[#A8A095] mb-1">Số lượt</label>
                    <input
                      type="number"
                      min={8}
                      max={35}
                      value={editorMoves}
                      onChange={(e) => setEditorMoves(Math.max(8, Math.min(35, Number(e.target.value) || 18)))}
                      className="w-full px-2.5 py-2 bg-[#0D1219] border border-white/15 rounded-lg text-[#F7F3EA] font-mono-num"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#C8C0B4]">Cọ vẽ ô bàn cờ (Cell Brush)</p>
                <div className="grid grid-cols-2 gap-2">
                  {BRUSH_OPTIONS.map((opt) => (
                    <button
                      key={opt.code}
                      type="button"
                      onClick={() => setBrush(opt.code)}
                      className={`px-3 py-2 text-xs rounded-lg border text-left transition-colors cursor-pointer ${
                        brush === opt.code
                          ? 'border-amber-400 bg-amber-400/15 text-[#F7F3EA] font-semibold'
                          : 'border-white/10 bg-[#18202C] text-[#C8C0B4] hover:border-white/25'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 space-y-3">
                <div className="flex items-center justify-between text-xs font-mono-num text-[#C8C0B4]">
                  <span>Đất Sét: {editorCounts.crates}</span>
                  <span>Ấn Ký: {editorCounts.seals}</span>
                  <span>Ô chơi: {editorCounts.playable}</span>
                </div>

                <button
                  type="button"
                  onClick={handleLaunchCustomLevel}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-amber-400 hover:bg-amber-300 text-[#12161E] rounded-lg cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Playtest Custom Level ngay</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 p-6 bg-[#141B24] border border-white/10 rounded-xl flex flex-col items-center">
              <div
                className="w-full max-w-[460px] aspect-square grid gap-2"
                style={{
                  gridTemplateColumns: `repeat(${editorSize}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${editorSize}, minmax(0, 1fr))`,
                }}
              >
                {editorGrid.map((row, r) =>
                  row.map((code, c) => {
                    const meta = BRUSH_OPTIONS.find((b) => b.code === code) ?? BRUSH_OPTIONS[0];
                    return (
                      <button
                        key={`${r}_${c}`}
                        type="button"
                        onClick={() => handlePaintCell(r, c)}
                        className={`rounded-lg border text-xs font-mono-num font-semibold flex items-center justify-center transition-transform hover:scale-[1.03] cursor-pointer ${meta.cls}`}
                      >
                        {meta.short}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: LIVE PLAYTEST TELEMETRY */}
        {activeTab === 'telemetry' && (
          <section className="bg-[#141B24] border border-white/10 rounded-xl overflow-hidden">
            <div className="px-5 py-4 bg-[#10161E] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#F7F3EA]">
                  Nhật Ký Playtest Telemetry (Dữ Liệu Thật Trong Phiên)
                </h2>
                <p className="text-xs text-[#A8A095] mt-0.5">
                  Mỗi lần bạn thắng hoặc thua trong 108 vòng chơi, hệ thống ghi nhận dữ liệu để phục vụ phân tích cân bằng.
                </p>
              </div>
              {telemetry.length > 0 && (
                <button
                  type="button"
                  onClick={onClearTelemetry}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-rose-300 hover:text-rose-200 bg-[#18202C] border border-white/10 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa nhật ký</span>
                </button>
              )}
            </div>

            {telemetry.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <p className="text-sm text-[#C8C0B4]">Chưa có dữ liệu playtest nào được ghi nhận.</p>
                <button
                  type="button"
                  onClick={() => onPlayLevel(1)}
                  className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#12161E] rounded-lg cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Chơi thử Vòng 1</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#10161E]/60 text-[#A8A095] border-b border-white/10">
                    <tr>
                      <th className="py-3 px-4 font-medium">Vòng chơi</th>
                      <th className="py-3 px-4 font-medium">Kết quả</th>
                      <th className="py-3 px-4 font-medium">Lượt dùng / Dư</th>
                      <th className="py-3 px-4 font-medium">Điểm</th>
                      <th className="py-3 px-4 font-medium">Gốm ĐB / Chuỗi</th>
                      <th className="py-3 px-4 font-medium">Ad Rescue</th>
                      <th className="py-3 px-4 font-medium">Xu (+ / -)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/8 font-mono-num">
                    {telemetry.map((entry) => (
                      <tr key={entry.id}>
                        <td className="py-3 px-4 font-sans font-medium text-[#F7F3EA]">
                          Lv.{entry.levelId} · {entry.levelName}
                        </td>
                        <td className="py-3 px-4 font-sans">
                          <span className={entry.outcome === 'win' ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                            {entry.outcome === 'win' ? `Thắng (${entry.stars}★)` : 'Hết lượt'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#C8C0B4]">
                          {entry.movesUsed} / +{entry.movesLeft}
                        </td>
                        <td className="py-3 px-4 text-[#F7F3EA]">{entry.score.toLocaleString()}</td>
                        <td className="py-3 px-4 text-amber-300">
                          {entry.specialsForged} / {entry.chainsTriggered}
                        </td>
                        <td className="py-3 px-4 text-[#C8C0B4]">{entry.adTriggered ? 'Yes' : '—'}</td>
                        <td className="py-3 px-4 text-[#C8C0B4]">
                          +{entry.coinsEarned} / -{entry.coinsSpent}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};
