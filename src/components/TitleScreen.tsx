import React, { useEffect, useState } from 'react';
import { Map, Play, Presentation, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { AppWorkspace, LevelConfig, PlayerProfile } from '../types/game';
import { LegalModal } from './LegalModal';
import { PWAInstallButton } from './PWAInstallButton';
import { SunstoneLogoMark } from './TileGlyph';

const TITLE_BACKDROP_SRC = '/src/assets/images/sunstone_title_backdrop_1797066100049.jpg';

interface TitleScreenProps {
  profile: PlayerProfile;
  levels: LevelConfig[];
  onStartPlay: (levelId?: number) => void;
  onNavigate: (workspace: AppWorkspace) => void;
  onToggleSound: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  profile,
  levels,
  onStartPlay,
  onNavigate,
  onToggleSound,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [showLegal, setShowLegal] = useState(false);

  const mainLevels = levels.filter((l) => !l.isCustom);
  const totalStars = Object.values(profile.completedLevels).reduce((sum, rec) => sum + rec.stars, 0);
  const maxStars = mainLevels.length * 3;
  const completedCount = Object.keys(profile.completedLevels).length;
  const nextLevelId = Math.min(completedCount + 1, mainLevels.length);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStartPlay(nextLevelId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [nextLevelId, onStartPlay]);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0D1219] flex flex-col justify-between">
      {/* Full-bleed illustrated key-art backdrop */}
      {!imgFailed ? (
        <img
          src={TITLE_BACKDROP_SRC}
          alt="Mediterranean ceramic kiln workshop at twilight"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-right select-none"
        />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_40%,#2a1f16_0%,#0d1219_68%)]" />
      )}

      {/* Measured contrast scrim protecting left 45% negative space */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#0B0F16]/95 via-[#0B0F16]/82 to-[#0B0F16]/25"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-[#0B0F16]/90 via-transparent to-[#0B0F16]/45"
        aria-hidden="true"
      />

      {/* Minimal top-right audio toggle & quiet metadata */}
      <div className="relative z-10 flex items-center justify-between px-6 sm:px-10 pt-6">
        <div className="flex items-center gap-3 text-xs text-[#C8C0B4]">
          <span>Casual Puzzle Web App</span>
          <span aria-hidden="true">·</span>
          <span>108 Levels (11 Chapters)</span>
          <span aria-hidden="true">·</span>
          <span>Web Ad Engine &amp; LiveOps</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={profile.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-[#E5DEC9] bg-[#161D27]/85 border border-white/10 rounded-lg hover:bg-[#1E2736] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {profile.soundEnabled ? <Volume2 className="w-4 h-4 text-amber-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            <span>{profile.soundEnabled ? 'Sound On' : 'Muted'}</span>
          </button>
        </div>
      </div>

      {/* Main focal anchor over calm left negative space */}
      <main className="relative z-10 max-w-6xl w-full mx-auto px-6 sm:px-10 py-10 flex-1 flex items-center">
        <div className="max-w-xl">
          {/* Bespoke SVG Title Lockup */}
          <div className="flex items-center gap-4 mb-5">
            <SunstoneLogoMark className="w-14 h-14 shrink-0" />
            <div>
              <p className="text-xs font-medium tracking-widest text-amber-400/90">
                108-LEVEL CASUAL PUZZLE WEB APP
              </p>
              <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-tight text-[#F7F3EA] leading-none mt-1">
                SUNSTONE
              </h1>
            </div>
          </div>

          <p className="text-base sm:text-lg text-[#D6CFC2] leading-relaxed mb-8 max-w-lg">
            Phiên bản Web App hoàn chỉnh với <strong>108 vòng chơi (11 chương)</strong> tiến hóa
            độ khó liên tục, cơ chế giữ chân Chuỗi Thắng, Vòng Quay May Mắn, hệ thống kích hoạt
            quảng cáo Web tự động (Interstitial, Rewarded, Banner) và bộ công cụ cân bằng trực tiếp.
          </p>

          {/* Primary Start CTA + Clean Secondary Studio Views */}
          <div className="flex flex-wrap items-center gap-3 mb-7">
            <button
              type="button"
              onClick={() => onStartPlay(nextLevelId)}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-[#12161E] bg-amber-400 hover:bg-amber-300 active:scale-[0.99] rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-lg shadow-amber-500/20"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{completedCount > 0 ? `Play Level ${nextLevelId}` : 'Play Web App'}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('MAP')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-medium text-[#F3EFE6] bg-[#18202C]/90 hover:bg-[#222D3D] border border-white/12 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Map className="w-4 h-4 text-amber-400" />
              <span>108-Level Map</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('PRESENTATION')}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-medium text-[#F3EFE6] bg-[#18202C]/90 hover:bg-[#222D3D] border border-white/12 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Presentation className="w-4 h-4 text-amber-400" />
              <span>GD Deck</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('BALANCING')}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-medium text-[#F3EFE6] bg-[#18202C]/90 hover:bg-[#222D3D] border border-white/12 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4 text-amber-400" />
              <span>Sheet &amp; Ads</span>
            </button>
          </div>

          {/* Unboxed clean progress metadata strip */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#C8C0B4] pt-5 border-t border-white/10 font-mono-num">
            <span>
              Levels: <strong className="text-[#F3EFE6]">{completedCount}/{mainLevels.length}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Stars: <strong className="text-amber-300">{totalStars}/{maxStars}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Win Streak: <strong className="text-amber-300">{profile.winStreak}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Coins: <strong className="text-[#F3EFE6]">{profile.coins}</strong>
            </span>
          </div>
        </div>
      </main>

      {/* Single flat control-hint line */}
      <footer className="relative z-10 px-6 sm:px-10 pb-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#A8A095]">
        <span>Enter Play Now · Click Cluster to Fire · H Hint · R Restart · Esc Menu</span>
        <div className="flex items-center gap-3">
          <span>108 Progressive Levels · Win Streaks</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setShowLegal(true)}
            className="text-[#C8C0B4] hover:text-amber-300 underline underline-offset-2 cursor-pointer"
          >
            Privacy &amp; Terms
          </button>
        </div>
      </footer>

      {showLegal && <LegalModal onClose={() => setShowLegal(false)} />}
    </div>
  );
};
