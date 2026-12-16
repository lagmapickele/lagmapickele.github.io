import React, { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Flame,
  Gem,
  Gift,
  Hammer,
  Heart,
  Lock,
  Play,
  RotateCw,
  ShoppingBag,
  Shuffle,
  Star,
  Tv,
  Unlock,
} from 'lucide-react';
import { CHAPTERS, DAILY_QUESTS } from '../data/defaultConfig';
import { AdConfig, AppWorkspace, LevelConfig, PlayerProfile } from '../types/game';
import { PWAInstallButton } from './PWAInstallButton';
import { StudioTopBar } from './StudioTopBar';
import { WebBannerAdSlot, WebRectangleAdSpace } from './WebAdSystem';

interface WorldMapViewProps {
  levels: LevelConfig[];
  profile: PlayerProfile;
  adConfig: AdConfig;
  onSelectLevel: (levelId: number) => void;
  onClaimChapterChest: (chapterId: number) => void;
  onClaimQuest: (questId: string) => void;
  onSpinWheel: (usedAd: boolean) => { label: string };
  onTriggerAdSpin: () => void;
  onTriggerAdHeartRefill: () => void;
  onBannerClick: (levelId: number) => void;
  onToggleSandboxUnlock: () => void;
  onOpenShop: () => void;
  onOpenLiveOps: () => void;
  onNavigate: (workspace: AppWorkspace) => void;
}

export const WorldMapView: React.FC<WorldMapViewProps> = ({
  levels,
  profile,
  adConfig,
  onSelectLevel,
  onClaimChapterChest,
  onClaimQuest,
  onSpinWheel,
  onTriggerAdSpin,
  onTriggerAdHeartRefill,
  onBannerClick,
  onToggleSandboxUnlock,
  onOpenShop,
  onOpenLiveOps,
  onNavigate,
}) => {
  const completedIds = Object.keys(profile.completedLevels).map(Number);
  const highestCompleted = completedIds.length > 0 ? Math.max(...completedIds) : 0;
  const nextRecommendedLevel = Math.min(108, highestCompleted + 1);

  const initialChapter =
    CHAPTERS.find((ch) => nextRecommendedLevel >= ch.startLevel && nextRecommendedLevel <= ch.endLevel)?.id ?? 1;

  const [selectedChapterId, setSelectedChapterId] = useState<number>(initialChapter);
  const [wheelResult, setWheelResult] = useState<string | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);

  const currentChapter = CHAPTERS.find((c) => c.id === selectedChapterId) ?? CHAPTERS[0];

  const chapterLevels = useMemo(
    () =>
      levels.filter(
        (l) => !l.isCustom && l.id >= currentChapter.startLevel && l.id <= currentChapter.endLevel
      ),
    [levels, currentChapter]
  );

  const chapterStars = chapterLevels.reduce(
    (sum, lvl) => sum + (profile.completedLevels[lvl.id]?.stars ?? 0),
    0
  );
  const chapterMaxStars = chapterLevels.length * 3;
  const chapterCompletedCount = chapterLevels.filter((l) => Boolean(profile.completedLevels[l.id])).length;
  const canClaimChest =
    chapterCompletedCount >= Math.ceil(chapterLevels.length * 0.5) &&
    !profile.claimedChapterChests.includes(currentChapter.id);
  const chestClaimed = profile.claimedChapterChests.includes(currentChapter.id);

  const totalStarsAll = Object.values(profile.completedLevels).reduce((s, r) => s + r.stars, 0);

  const handleFreeSpin = () => {
    if (isSpinning || profile.freeSpinsLeft <= 0) return;
    setIsSpinning(true);
    setTimeout(() => {
      const res = onSpinWheel(false);
      setWheelResult(res.label);
      setIsSpinning(false);
    }, 520);
  };

  return (
    <div className="min-h-screen w-full bg-[#0D1219] text-[#F3EFE6] flex flex-col">
      <StudioTopBar activeWorkspace="MAP" onNavigate={onNavigate} />

      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Top App Status & Progression Hook Strip */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-8 p-5 bg-[#141B24] border border-white/10 rounded-xl flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-amber-400">
                  Sunstone Web App · 108 Vòng Chơi · 11 Chương Lò Gốm
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F7F3EA] mt-1">
                  Bản Đồ Hành Trình &amp; Chuỗi Thắng
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs font-mono-num">
                <span className="inline-flex items-center gap-1.5 text-[#F3EFE6]">
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  {profile.coins} Xu
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <Gem className="w-3.5 h-3.5 text-amber-400" />
                  {profile.gems} Ngọc
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#F3EFE6]">
                  <Heart className="w-3.5 h-3.5 text-rose-400" />
                  {profile.hearts}/{profile.maxHearts}
                </span>
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {totalStarsAll}/{levels.filter((l) => !l.isCustom).length * 3}
                </span>
              </div>
            </div>

            {/* Win Streak & Quick Actions Row */}
            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs">
                <Flame
                  className={`w-5 h-5 ${profile.winStreak > 0 ? 'text-amber-400' : 'text-[#66605A]'}`}
                />
                <div>
                  <p className="font-semibold text-[#F7F3EA]">
                    Chuỗi Thắng (Win Streak):{' '}
                    <span className="font-mono-num text-amber-300">{profile.winStreak}</span>
                    <span className="text-[#8E877D] font-normal"> · Kỷ lục: {profile.bestWinStreak}</span>
                  </p>
                  <p className="text-[11px] text-[#A8A095]">
                    {profile.winStreak >= 3
                      ? 'Đang kích hoạt Tầng 3: Bắt đầu màn với 1 Tia Lò + 1 Bom 3×3 miễn phí!'
                      : profile.winStreak === 2
                      ? 'Đang kích hoạt Tầng 2: Bắt đầu màn với 1 Tia Lò miễn phí!'
                      : 'Thắng liên tiếp 2 màn để nhận Tia Lò miễn phí đầu trận (Streak Hook).'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectLevel(nextRecommendedLevel)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#12161E] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Tiếp tục Màn {nextRecommendedLevel}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenLiveOps}
                  className="px-3.5 py-2.5 text-xs font-medium bg-[#18202C] hover:bg-[#222D3D] border border-white/10 rounded-lg text-[#F3EFE6] cursor-pointer whitespace-nowrap"
                >
                  LiveOps
                </button>
                <button
                  type="button"
                  onClick={onOpenShop}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium bg-[#18202C] hover:bg-[#222D3D] border border-white/10 rounded-lg text-[#F3EFE6] cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
                  <span>Shop</span>
                </button>
                <PWAInstallButton compact />
              </div>
            </div>
          </div>

          {/* Right Hook Card: Lucky Kiln Wheel (Ad-Powered Retention Hook) */}
          <div className="lg:col-span-4 p-5 bg-[#141B24] border border-white/10 rounded-xl flex flex-col justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-amber-400">Daily Hook · Rewarded Ad Loop</p>
              <h2 className="text-base font-semibold text-[#F7F3EA] mt-0.5">Vòng Quay Lò Gốm May Mắn</h2>
              <p className="text-xs text-[#A8A095] mt-1">
                Nhận ngẫu nhiên Xu, Ngọc, Búa Lò hoặc Xáo Bàn. Hết lượt miễn phí có thể quay thêm bằng Web Ad.
              </p>
            </div>

            {wheelResult && (
              <div className="px-3 py-2 text-xs text-amber-200 bg-amber-500/10 border border-amber-400/25 rounded-lg">
                Trúng thưởng: <strong>{wheelResult}</strong>
              </div>
            )}

            <div className="flex items-center gap-2">
              {profile.freeSpinsLeft > 0 ? (
                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={handleFreeSpin}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#12161E] rounded-lg cursor-pointer disabled:opacity-60"
                >
                  <RotateCw className={`w-3.5 h-3.5 ${isSpinning ? 'animate-spin' : ''}`} />
                  <span>Quay miễn phí ({profile.freeSpinsLeft})</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onTriggerAdSpin}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#12161E] rounded-lg cursor-pointer"
                >
                  <Tv className="w-3.5 h-3.5" />
                  <span>Xem Web Ad · Quay thêm</span>
                </button>
              )}

              {profile.hearts < profile.maxHearts && (
                <button
                  type="button"
                  onClick={onTriggerAdHeartRefill}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium bg-[#18202C] hover:bg-[#222D3D] border border-white/10 text-rose-300 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Heart className="w-3.5 h-3.5" />
                  <span>+2 Tim (Ad)</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Main 108-Level Chapter Explorer + Daily Quests */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: 11 Chapter Rail */}
          <aside className="lg:col-span-4 bg-[#141B24] border border-white/10 rounded-xl p-4 space-y-2">
            <div className="flex items-center justify-between px-2 pb-2 border-b border-white/10">
              <span className="text-xs font-semibold text-[#E5DEC9]">11 Chương (Lv.1 – Lv.108)</span>
              <button
                type="button"
                onClick={onToggleSandboxUnlock}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                {profile.unlockAllSandbox ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                <span>{profile.unlockAllSandbox ? 'Mở khóa 108 màn' : 'Chế độ tuần tự'}</span>
              </button>
            </div>

            <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
              {CHAPTERS.map((ch) => {
                const isSelected = ch.id === selectedChapterId;
                const chLvls = levels.filter((l) => !l.isCustom && l.id >= ch.startLevel && l.id <= ch.endLevel);
                const done = chLvls.filter((l) => Boolean(profile.completedLevels[l.id])).length;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChapterId(ch.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-amber-400/15 border border-amber-400/40 text-[#F7F3EA]'
                        : 'bg-[#18202C]/60 border border-transparent hover:border-white/10 text-[#C8C0B4]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{ch.name}</p>
                      <p className="text-[11px] text-[#8E877D] truncate">
                        Lv.{ch.startLevel}–{ch.endLevel} · {ch.themeSubtitle}
                      </p>
                    </div>
                    <span className="text-xs font-mono-num text-amber-300 shrink-0">
                      {done}/{chLvls.length}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2">
              <WebRectangleAdSpace
                adConfig={adConfig}
                levelId={nextRecommendedLevel}
                onClickSlot={() => onBannerClick(nextRecommendedLevel)}
                onConfigureAds={() => onNavigate('BALANCING')}
              />
            </div>
          </aside>

          {/* Right: Selected Chapter Level Grid + Chapter Chest + Daily Quests */}
          <div className="lg:col-span-8 space-y-6">
            <div className="p-5 bg-[#141B24] border border-white/10 rounded-xl space-y-5">
              {/* Chapter Header & Milestone Chest */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#F7F3EA]">{currentChapter.name}</h2>
                  <p className="text-xs text-[#A8A095] mt-0.5">
                    {currentChapter.mechanicHighlight} · Sao chương:{' '}
                    <span className="font-mono-num text-amber-300">
                      {chapterStars}/{chapterMaxStars}
                    </span>
                  </p>
                </div>

                {chestClaimed ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                    <Check className="w-4 h-4" />
                    Đã mở Rương Chương {currentChapter.id}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!canClaimChest}
                    onClick={() => onClaimChapterChest(currentChapter.id)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-amber-400 hover:bg-amber-300 text-[#12161E] disabled:bg-[#1D2634] disabled:text-[#8E877D] disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                  >
                    <Gift className="w-4 h-4" />
                    <span>
                      Rương Chương (+{currentChapter.chestCoins} Xu · +{currentChapter.chestGems} Ngọc)
                    </span>
                  </button>
                )}
              </div>

              {/* Level Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {chapterLevels.map((lvl) => {
                  const rec = profile.completedLevels[lvl.id];
                  const unlocked =
                    profile.unlockAllSandbox || lvl.id === 1 || lvl.id <= highestCompleted + 1;
                  const isBoss = lvl.difficulty === 'Boss';
                  const isSpike = lvl.difficulty === 'Hard Spike';

                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onSelectLevel(lvl.id)}
                      className={`p-3.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-2.5 min-h-[112px] ${
                        !unlocked
                          ? 'bg-[#10151D] border-white/5 text-[#66605A] cursor-not-allowed'
                          : isBoss
                          ? 'bg-[#201920] hover:bg-[#2A2029] border-amber-400/45 text-[#F7F3EA] cursor-pointer'
                          : isSpike
                          ? 'bg-[#1D1820] hover:bg-[#251E2A] border-rose-400/30 text-[#F7F3EA] cursor-pointer'
                          : 'bg-[#18202C] hover:bg-[#202B3B] border-white/10 text-[#F7F3EA] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono-num text-lg font-bold">
                          {lvl.id}
                        </span>
                        {!unlocked ? (
                          <Lock className="w-3.5 h-3.5 text-[#66605A]" />
                        ) : (
                          <span
                            className={`text-[10px] font-medium ${
                              isBoss
                                ? 'text-amber-300'
                                : isSpike
                                ? 'text-rose-300'
                                : lvl.difficulty === 'Relief'
                                ? 'text-emerald-300'
                                : 'text-[#A8A095]'
                            }`}
                          >
                            {lvl.difficulty}
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] text-[#C8C0B4] line-clamp-1">{lvl.name}</p>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                (rec?.stars ?? 0) >= s
                                  ? 'text-amber-400 fill-amber-400'
                                  : 'text-white/15'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] font-mono-num text-[#8E877D]">
                          {lvl.moves}m
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Daily Quests Retention Panel */}
            <div className="p-5 bg-[#141B24] border border-white/10 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#F7F3EA]">Nhiệm Vụ Hằng Ngày (Daily Quests)</h3>
                <div className="flex items-center gap-3 text-xs text-[#A8A095] font-mono-num">
                  <span className="inline-flex items-center gap-1">
                    <Hammer className="w-3.5 h-3.5 text-amber-400" /> {profile.boosters.hammer}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Shuffle className="w-3.5 h-3.5 text-amber-400" /> {profile.boosters.shuffle}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {DAILY_QUESTS.map((q) => {
                  const current = Math.min(q.target, profile.questProgress[q.metric]);
                  const done = current >= q.target;
                  const claimed = profile.claimedQuests.includes(q.id);
                  const pct = Math.round((current / q.target) * 100);

                  return (
                    <div
                      key={q.id}
                      className="p-3.5 bg-[#18202C] border border-white/10 rounded-lg space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-[#F7F3EA]">{q.title}</p>
                          <p className="text-[11px] font-mono-num text-[#A8A095] mt-0.5">
                            {current}/{q.target} · +{q.rewardCoins} Xu · +{q.rewardGems} Ngọc
                          </p>
                        </div>
                        {claimed ? (
                          <span className="text-xs text-emerald-400 font-medium">Đã nhận</span>
                        ) : done ? (
                          <button
                            type="button"
                            onClick={() => onClaimQuest(q.id)}
                            className="px-3 py-1 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#12161E] rounded-md cursor-pointer whitespace-nowrap"
                          >
                            Nhận
                          </button>
                        ) : (
                          <span className="text-xs font-mono-num text-[#8E877D]">{pct}%</span>
                        )}
                      </div>
                      <div className="h-1.5 w-full bg-[#0D1219] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-400 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      <WebBannerAdSlot
        adConfig={adConfig}
        levelId={nextRecommendedLevel}
        onBannerClick={() => onBannerClick(nextRecommendedLevel)}
        onTriggerBonusAd={onTriggerAdSpin}
      />
    </div>
  );
};
