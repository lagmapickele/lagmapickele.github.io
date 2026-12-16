import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Play, SlidersHorizontal } from 'lucide-react';
import { AppWorkspace, EconomyConfig, LevelConfig, TelemetryEntry } from '../types/game';
import { StudioTopBar } from './StudioTopBar';
import { GlazeGlyph, SpecialGlyph } from './TileGlyph';

const LIVEOPS_BANNER_SRC = '/src/assets/images/sunstone_liveops_banner_1797066100880.jpg';
const TITLE_ART_SRC = '/src/assets/images/sunstone_title_backdrop_1797066100049.jpg';

interface PresentationDeckProps {
  levels: LevelConfig[];
  economy: EconomyConfig;
  telemetry: TelemetryEntry[];
  onNavigate: (workspace: AppWorkspace) => void;
  onJumpToLevel: (levelId: number) => void;
}

const SLIDE_TITLES = [
  '01. Product Vision & Pitch',
  '02. Core Loop & Mechanics',
  '03. Level Design & Pacing',
  '04. F2P Economy & Shop',
  '05. LiveOps & Retention',
  '06. Analytics & KPI Targets',
  '07. Agile & Production Pipeline',
  '08. Interactive Demo & Tools',
];

export const PresentationDeck: React.FC<PresentationDeckProps> = ({
  levels,
  economy,
  telemetry,
  onNavigate,
  onJumpToLevel,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [liveOpsImgFailed, setLiveOpsImgFailed] = useState(false);

  const totalSlides = SLIDE_TITLES.length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setSlideIdx((i) => Math.min(totalSlides - 1, i + 1));
      if (e.key === 'ArrowLeft') setSlideIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [totalSlides]);

  // Live session telemetry aggregations for Slide 6
  const totalAttempts = telemetry.length;
  const totalWins = telemetry.filter((t) => t.outcome === 'win').length;
  const sessionWinRate = totalAttempts > 0 ? Math.round((totalWins / totalAttempts) * 100) : null;
  const totalSpecials = telemetry.reduce((s, t) => s + t.specialsForged, 0);

  // Sawtooth chart points derived directly from live level config
  const coreLevels = levels.filter((l) => !l.isCustom).slice(0, 8);
  const chartW = 560;
  const chartH = 210;
  const padX = 42;
  const padY = 24;
  const sawtoothPoints = coreLevels.map((lvl, idx) => {
    const x = padX + (idx / Math.max(1, coreLevels.length - 1)) * (chartW - padX * 2);
    // Difficulty = 100 - expectedWinRate (higher line = harder level)
    const difficultyScore = 100 - lvl.expectedWinRate;
    const y = chartH - padY - (difficultyScore / 80) * (chartH - padY * 2);
    return { x, y, lvl, difficultyScore };
  });
  const sawtoothPath = sawtoothPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  return (
    <div className="min-h-screen w-full bg-[#0D1219] text-[#F3EFE6] flex flex-col">
      <StudioTopBar activeWorkspace="PRESENTATION" onNavigate={onNavigate} />

      <div className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6 items-start">
        {/* Left Slide Index Rail */}
        <aside className="bg-[#141B24] border border-white/10 rounded-xl p-4 space-y-1.5">
          <p className="text-xs font-semibold text-[#A8A095] px-2 pb-2 border-b border-white/10">
            Game Design Pitch Deck
          </p>
          {SLIDE_TITLES.map((title, idx) => (
            <button
              key={title}
              type="button"
              onClick={() => setSlideIdx(idx)}
              className={`w-full text-left px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer truncate ${
                slideIdx === idx
                  ? 'bg-amber-400 text-[#12161E] font-semibold'
                  : 'text-[#C8C0B4] hover:bg-white/5 hover:text-[#F7F3EA]'
              }`}
            >
              {title}
            </button>
          ))}

          <div className="pt-3 mt-3 border-t border-white/10 px-2 text-[11px] text-[#8E877D]">
            Dùng phím <span className="font-mono-num text-[#E5DEC9]">← / →</span> để chuyển slide.
          </div>
        </aside>

        {/* Active Slide Stage */}
        <section className="bg-[#141B24] border border-white/10 rounded-xl overflow-hidden flex flex-col min-h-[600px]">
          {/* Slide Header Meta */}
          <div className="px-7 py-4 bg-[#10161E] border-b border-white/10 flex items-center justify-between gap-4 text-xs text-[#A8A095]">
            <span>Sunstone · Casual Puzzle Game Design Document</span>
            <span className="font-mono-num text-amber-300 font-semibold">
              Slide {String(slideIdx + 1).padStart(2, '0')} / {String(totalSlides).padStart(2, '0')}
            </span>
          </div>

          {/* Slide Body */}
          <div className="p-7 sm:p-10 flex-1 flex flex-col justify-center">
            {/* SLIDE 0: PRODUCT VISION */}
            {slideIdx === 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                  <div>
                    <p className="text-xs font-medium text-amber-400 mb-2">
                      01. Executive Pitch · Casual / Puzzle (Mobile &amp; PC)
                    </p>
                    <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F7F3EA] leading-tight [text-wrap:balance]">
                      SUNSTONE — Chiến thuật phá cụm gốm nung chuẩn vận hành Free-to-Play
                    </h1>
                    <p className="text-sm sm:text-base text-[#D6CFC2] leading-relaxed mt-4">
                      Sunstone kết hợp nhịp độ phản hồi tức thì của dòng <strong>Tap-to-Blast</strong>{' '}
                      (Toon Blast / Royal Match) với chiều sâu chiến thuật tích cụm đúc đặc biệt và
                      thẩm mỹ lò gốm Địa Trung Hải dễ nhận diện trên cả màn hình dọc Mobile lẫn PC.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10">
                    <div>
                      <p className="text-xs text-[#A8A095]">Target Audience</p>
                      <p className="text-sm font-semibold text-[#F7F3EA] mt-1">Casual 22–48 tuổi</p>
                      <p className="text-xs text-[#A8A095] mt-0.5">Phiên chơi ngắn 3–5 phút</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#A8A095]">Core USP</p>
                      <p className="text-sm font-semibold text-[#F7F3EA] mt-1">Zero-Misclick Tactile</p>
                      <p className="text-xs text-[#A8A095] mt-0.5">Xem trước cụm &amp; chuỗi nổ</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#A8A095]">Business Model</p>
                      <p className="text-sm font-semibold text-[#F7F3EA] mt-1">Hybrid F2P</p>
                      <p className="text-xs text-[#A8A095] mt-0.5">IAP + Rewarded Ads + LiveOps</p>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-xl overflow-hidden border border-white/10 bg-[#0D1219] min-h-[260px]">
                  {!heroImgFailed ? (
                    <img
                      src={TITLE_ART_SRC}
                      alt="Sunstone concept key art"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-6 text-xs text-[#A8A095]">
                      Sunstone Artisan Ceramic Key Art
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SLIDE 1: CORE LOOP & MECHANICS */}
            {slideIdx === 1 && (
              <div className="space-y-8">
                <div>
                  <p className="text-xs font-medium text-amber-400 mb-2">
                    02. Core Gameplay Loop &amp; Systemic Depth
                  </p>
                  <h2 className="font-display text-3xl font-bold text-[#F7F3EA] [text-wrap:balance]">
                    Dễ học trong 10 giây, đủ sâu để tối ưu hàng trăm màn chơi
                  </h2>
                </div>

                {/* Custom SVG Core Loop Diagram */}
                <div className="p-5 bg-[#10161E] border border-white/10 rounded-xl">
                  <svg viewBox="0 0 760 130" className="w-full h-auto" role="img" aria-label="Core Gameplay Loop diagram">
                    {[
                      { x: 10, title: '1. Core Play', sub: 'Phá cụm & Đúc Gốm Đặc Biệt' },
                      { x: 200, title: '2. Rewards', sub: 'Sao · Xu · Tia Lửa LiveOps' },
                      { x: 390, title: '3. Meta & Shop', sub: 'Mở rương · Nạp Booster' },
                      { x: 580, title: '4. Mastery', sub: 'Vượt Hard Spike & Boss' },
                    ].map((node, i) => (
                      <g key={node.title}>
                        <rect
                          x={node.x}
                          y="20"
                          width="165"
                          height="84"
                          rx="10"
                          fill="#18202C"
                          stroke={i === 0 ? '#F59E0B' : 'rgba(255,255,255,0.14)'}
                          strokeWidth="1.5"
                        />
                        <text x={node.x + 16} y="54" fill="#F7F3EA" fontSize="14" fontWeight="600">
                          {node.title}
                        </text>
                        <text x={node.x + 16} y="78" fill="#B5AEA2" fontSize="11">
                          {node.sub}
                        </text>
                        {i < 3 && (
                          <path
                            d={`M ${node.x + 168} 62 L ${node.x + 196} 62`}
                            stroke="#F59E0B"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                        )}
                      </g>
                    ))}
                    <path
                      d="M 662 104 C 662 124, 92 124, 92 104"
                      fill="none"
                      stroke="#F59E0B"
                      strokeOpacity="0.55"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    />
                  </svg>
                </div>

                {/* Mechanics & Accessibility Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-[#F7F3EA]">Hệ thống Đúc Gốm &amp; Chuỗi Nổ (Chain Synergy)</h3>
                    <div className="space-y-2 text-xs text-[#C8C0B4]">
                      <div className="flex items-center gap-3 p-2.5 bg-[#18202C] rounded-lg">
                        <SpecialGlyph special="line_h" className="w-6 h-6 text-amber-400 shrink-0" />
                        <span>
                          <strong className="text-[#F7F3EA]">5–6 viên → Tia Lò:</strong> Quét sạch cả hàng hoặc cột, xuyên qua lớp Đất Sét.
                        </span>
                      </div>
                      <div className="flex items-center gap-3 p-2.5 bg-[#18202C] rounded-lg">
                        <SpecialGlyph special="bomb" className="w-6 h-6 text-amber-400 shrink-0" />
                        <span>
                          <strong className="text-[#F7F3EA]">7–8 viên → Bom Lò 3×3:</strong> Phá vùng 9 ô và kích nổ dây chuyền Gốm Đặc Biệt khác.
                        </span>
                      </div>
                      <div className="flex items-center gap-3 p-2.5 bg-[#18202C] rounded-lg">
                        <SpecialGlyph special="prism" className="w-6 h-6 text-amber-400 shrink-0" />
                        <span>
                          <strong className="text-[#F7F3EA]">9+ viên → Nhật Thạch:</strong> Xóa toàn bộ 1 màu nhiều nhất trên bàn + làm nứt đất sét kế cận.
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-[#F7F3EA]">Chú ý chi tiết nhỏ (Craft &amp; Accessibility)</h3>
                    <div className="flex items-center gap-2.5 py-2">
                      {(['cobalt', 'amber', 'jade', 'cinnabar', 'plum'] as const).map((c) => (
                        <div
                          key={c}
                          className="w-10 h-10 rounded-lg bg-[#18202C] border border-white/12 flex items-center justify-center text-amber-300"
                        >
                          <GlazeGlyph color={c} className="w-5 h-5" />
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-[#C8C0B4] leading-relaxed">
                      Mỗi màu gốm đi kèm <strong>họa tiết hình học riêng biệt</strong> (Sóng, Mặt Trời, Lá, Lửa, Trăng)
                      giúp người chơi mù màu vẫn phân biệt 100%. Khi di chuột vào cụm 5+ viên, biểu tượng Gốm Đặc Biệt
                      sẽ hiển thị trước (Anticipation) kèm âm thanh ngũ cung tăng dần theo kích thước cụm.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 2: LEVEL DESIGN & SAWTOOTH PACING */}
            {slideIdx === 2 && (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-medium text-amber-400 mb-2">
                    03. Level Design &amp; Sawtooth Difficulty Pacing
                  </p>
                  <h2 className="font-display text-3xl font-bold text-[#F7F3EA] [text-wrap:balance]">
                    Đường cong độ khó hình răng cưa (Flow Channel)
                  </h2>
                </div>

                {/* Live Data-Driven SVG Sawtooth Chart */}
                <div className="p-5 bg-[#10161E] border border-white/10 rounded-xl">
                  <div className="flex items-center justify-between text-xs text-[#A8A095] mb-2">
                    <span>Độ khó mục tiêu = 100% − Expected Win Rate (Cập nhật trực tiếp từ Balance Sheet)</span>
                    <span className="font-mono-num text-amber-300">Lv.1 → Lv.8</span>
                  </div>
                  <svg viewBox={`0 0 ${chartW} ${chartH}`} className="w-full h-auto" role="img" aria-label="Sawtooth difficulty curve">
                    {/* Horizontal grid lines */}
                    {[20, 40, 60].map((val) => {
                      const y = chartH - padY - (val / 80) * (chartH - padY * 2);
                      return (
                        <g key={val}>
                          <line x1={padX} y1={y} x2={chartW - padX} y2={y} stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                          <text x={8} y={y + 4} fill="#8E877D" fontSize="10" className="font-mono-num">
                            {100 - val}%
                          </text>
                        </g>
                      );
                    })}
                    <path d={sawtoothPath} fill="none" stroke="#F59E0B" strokeWidth="2.5" strokeLinejoin="round" />
                    {sawtoothPoints.map((pt) => (
                      <g key={pt.lvl.id}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={pt.lvl.difficulty === 'Hard Spike' ? 6 : 4.5}
                          fill={pt.lvl.difficulty === 'Hard Spike' ? '#F43F5E' : '#F59E0B'}
                          stroke="#0D1219"
                          strokeWidth="2"
                        />
                        <text x={pt.x} y={chartH - 5} textAnchor="middle" fill="#C8C0B4" fontSize="10" className="font-mono-num">
                          Lv.{pt.lvl.id}
                        </text>
                        <text x={pt.x} y={pt.y - 10} textAnchor="middle" fill="#F7F3EA" fontSize="10" className="font-mono-num">
                          {pt.lvl.expectedWinRate}%
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 bg-[#18202C] rounded-lg space-y-1.5">
                    <p className="font-semibold text-[#F7F3EA]">Lv.1–4 · FTUE &amp; Onboarding</p>
                    <p className="text-[#B5AEA2] leading-relaxed">
                      Tỉ lệ thắng 76–96%. Mỗi màn chỉ giới thiệu <strong>tối đa 1 cơ chế mới</strong> (Cụm → Đặc biệt → Đất Sét → Ấn Ký)
                      để tối ưu hoàn tất Tutorial và D1 Retention.
                    </p>
                  </div>
                  <div className="p-4 bg-[#18202C] rounded-lg space-y-1.5">
                    <p className="font-semibold text-rose-300">Lv.5 &amp; Lv.8 · Hard Spikes</p>
                    <p className="text-[#B5AEA2] leading-relaxed">
                      Tỉ lệ thắng mục tiêu 38–44%. Tạo cảm giác thử thách (Near-Miss còn 1–2 mục tiêu), thúc đẩy dùng Booster
                      hoặc mua +5 Lượt bằng Ngọc.
                    </p>
                  </div>
                  <div className="p-4 bg-[#18202C] rounded-lg space-y-1.5">
                    <p className="font-semibold text-emerald-300">Lv.6 · Relief &amp; Mastery</p>
                    <p className="text-[#B5AEA2] leading-relaxed">
                      Đặt ngay sau Hard Spike Lv.5: bàn rộng 4 màu tạo combo Nhật Thạch liên hoàn, xả stress và
                      tăng hứng khởi trước khi mở khóa màu thứ 5 ở Lv.7.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 3: F2P ECONOMY & MONETIZATION */}
            {slideIdx === 3 && (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-medium text-amber-400 mb-2">
                    04. Free-to-Play Economy &amp; Ethical Monetization
                  </p>
                  <h2 className="font-display text-3xl font-bold text-[#F7F3EA] [text-wrap:balance]">
                    Kiến trúc tiền tệ kép (Sink &amp; Source) không Pay-to-Win
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-[#10161E] border border-white/10 rounded-xl space-y-2">
                    <p className="text-xs font-semibold text-amber-300">Soft Currency · Xu Vàng (Coins)</p>
                    <p className="text-xs text-[#C8C0B4]">
                      <strong>Sources:</strong> Thắng màn (+80 đến +320 Xu), Thưởng Sao (+{economy.starBonusCoins} Xu/sao), Rương LiveOps.
                    </p>
                    <p className="text-xs text-[#C8C0B4]">
                      <strong>Sinks:</strong> Búa Lò ({economy.hammerCostCoins} Xu), Xáo Bàn ({economy.shuffleCostCoins} Xu), Gói 3 Booster trong Shop.
                    </p>
                  </div>

                  <div className="p-4 bg-[#10161E] border border-white/10 rounded-xl space-y-2">
                    <p className="text-xs font-semibold text-amber-300">Hard Currency · Ngọc (Sun Gems)</p>
                    <p className="text-xs text-[#C8C0B4]">
                      <strong>Sources:</strong> Mốc LiveOps cao, Starter Pack, IAP Gem Pouch.
                    </p>
                    <p className="text-xs text-[#C8C0B4]">
                      <strong>Sinks:</strong> Mua +5 Lượt ở điểm Near-Miss ({economy.extraMovesCostGems} Ngọc), Hồi đầy 5 Tim ({economy.heartRefillCostGems} Ngọc).
                    </p>
                  </div>

                  <div className="p-4 bg-[#10161E] border border-white/10 rounded-xl space-y-2">
                    <p className="text-xs font-semibold text-rose-300">Session Pacer · 5 Tim Lò Lửa</p>
                    <p className="text-xs text-[#C8C0B4]">
                      Thắng không mất Tim — chỉ trừ 1 Tim khi thua màn. Giúp điều tiết nhịp chơi, tránh cạn nội dung quá sớm
                      và kích hoạt chu kỳ quay lại (Session Return).
                    </p>
                  </div>
                </div>

                <div className="p-5 bg-[#18202C] rounded-xl grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                  <div className="space-y-1.5">
                    <p className="font-semibold text-[#F7F3EA]">Chiến lược In-Game Shop &amp; Price Anchoring</p>
                    <p className="text-[#B5AEA2] leading-relaxed">
                      <strong>Starter Pack ($1.99 · 400% Value)</strong> đóng vai trò phá băng giao dịch đầu tiên
                      (First-Time Buyer Conversion). Khi người chơi đã vượt qua rào cản tâm lý mua lần đầu, tỉ lệ mua
                      các gói LiveOps cuối tuần ($4.99) tăng gấp 3–4 lần.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <p className="font-semibold text-[#F7F3EA]">Hybrid Monetization với Rewarded Ads</p>
                    <p className="text-[#B5AEA2] leading-relaxed">
                      95%+ người chơi F2P không chi tiêu IAP vẫn tạo doanh thu ổn định qua <strong>Rewarded Video tự nguyện</strong>:
                      +3 Lượt khi hết lượt (giới hạn 1 lần/màn) giúp giữ trải nghiệm công bằng, không ép quảng cáo Interstitial gây bỏ game.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 4: LIVEOPS & RETENTION */}
            {slideIdx === 4 && (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-medium text-amber-400 mb-2">
                    05. LiveOps Architecture &amp; 14-Day Retention Cadence
                  </p>
                  <h2 className="font-display text-3xl font-bold text-[#F7F3EA] [text-wrap:balance]">
                    Giữ chân D7 &amp; D30 bằng vòng lặp sự kiện tái sử dụng lõi gameplay
                  </h2>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                  <div className="lg:col-span-5 rounded-xl overflow-hidden border border-white/10 bg-[#0D1219] flex flex-col">
                    {!liveOpsImgFailed ? (
                      <img
                        src={LIVEOPS_BANNER_SRC}
                        alt="Solstice Kiln Rush LiveOps banner"
                        referrerPolicy="no-referrer"
                        onError={() => setLiveOpsImgFailed(true)}
                        className="h-44 w-full object-cover"
                      />
                    ) : (
                      <div className="h-44 bg-[#18202C]" />
                    )}
                    <div className="p-4 space-y-1.5 text-xs">
                      <p className="font-semibold text-amber-300">Sự kiện đang chạy trong Demo: Solstice Kiln Rush</p>
                      <p className="text-[#B5AEA2] leading-relaxed">
                        Mọi viên gốm bị phá đều tích lũy Tia Lửa vào thanh mốc 4 phần thưởng — không đòi hỏi học luật mới
                        nhưng tạo mục tiêu ngắn hạn cực mạnh cho mỗi phiên chơi.
                      </p>
                    </div>
                  </div>

                  <div className="lg:col-span-7 p-5 bg-[#10161E] border border-white/10 rounded-xl space-y-4">
                    <p className="text-xs font-semibold text-[#F7F3EA]">Lịch Vận Hành LiveOps 2 Tuần (Cadence)</p>
                    <div className="grid grid-cols-7 gap-1.5 text-[11px] text-center font-mono-num">
                      {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
                        <div key={d} className="text-[#8E877D] py-1">{d}</div>
                      ))}
                      {[
                        { label: 'Login', tone: 'bg-[#18202C] text-[#C8C0B4]' },
                        { label: 'Login', tone: 'bg-[#18202C] text-[#C8C0B4]' },
                        { label: 'Rush', tone: 'bg-amber-400/20 text-amber-300 border border-amber-400/30' },
                        { label: 'Rush', tone: 'bg-amber-400/20 text-amber-300 border border-amber-400/30' },
                        { label: 'Streak', tone: 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' },
                        { label: 'Streak', tone: 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30' },
                        { label: 'Boss', tone: 'bg-rose-500/20 text-rose-300 border border-rose-400/30' },
                      ].map((slot, i) => (
                        <div key={i} className={`py-3 rounded-lg ${slot.tone}`}>
                          W1 · {slot.label}
                        </div>
                      ))}
                      {[
                        { label: 'Login', tone: 'bg-[#18202C] text-[#C8C0B4]' },
                        { label: 'Double', tone: 'bg-sky-500/20 text-sky-300 border border-sky-400/30' },
                        { label: 'Rush', tone: 'bg-amber-400/20 text-amber-300 border border-amber-400/30' },
                        { label: 'Rush', tone: 'bg-amber-400/20 text-amber-300 border border-amber-400/30' },
                        { label: 'Race', tone: 'bg-amber-400/25 text-amber-200 border border-amber-400/40' },
                        { label: 'Race', tone: 'bg-amber-400/25 text-amber-200 border border-amber-400/40' },
                        { label: 'Chest', tone: 'bg-rose-500/20 text-rose-300 border border-rose-400/30' },
                      ].map((slot, i) => (
                        <div key={i} className={`py-3 rounded-lg ${slot.tone}`}>
                          W2 · {slot.label}
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-[#B5AEA2] leading-relaxed">
                      <strong>Tác động KPI dự kiến:</strong> Sự kiện cuối tuần (Streak &amp; Race) tạo điểm nhấn đăng nhập thứ 6–CN,
                      nâng D7 Retention thêm +3–5% và tăng tỉ lệ mua Weekend Offer thêm +25%.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 5: ANALYTICS & KPI TARGETS */}
            {slideIdx === 5 && (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-medium text-amber-400 mb-2">
                    06. Data-Driven Game Design &amp; KPI Benchmarks
                  </p>
                  <h2 className="font-display text-3xl font-bold text-[#F7F3EA] [text-wrap:balance]">
                    Dùng dữ liệu thực tế để phát hiện điểm nghẽn và tối ưu trải nghiệm
                  </h2>
                </div>

                {/* Benchmark Table */}
                <div className="overflow-x-auto border border-white/10 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#10161E] text-[#A8A095] border-b border-white/10">
                      <tr>
                        <th className="py-3 px-4 font-medium">Chỉ số KPI</th>
                        <th className="py-3 px-4 font-medium">Mục tiêu Benchmark</th>
                        <th className="py-3 px-4 font-medium">Tín hiệu cảnh báo</th>
                        <th className="py-3 px-4 font-medium">Hành động cải thiện của Game Designer</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/8 text-[#D6CFC2]">
                      <tr>
                        <td className="py-3 px-4 font-semibold text-[#F7F3EA]">D1 / D7 / D30 Retention</td>
                        <td className="py-3 px-4 font-mono-num text-amber-300">42% / 16% / 6%</td>
                        <td className="py-3 px-4">D1 &lt; 35%</td>
                        <td className="py-3 px-4">Rà soát phễu FTUE Lv.1–5, tăng tỉ lệ thắng màn đầu &amp; tốc độ mở khóa combo.</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-semibold text-[#F7F3EA]">Level Pass Rate</td>
                        <td className="py-3 px-4 font-mono-num text-amber-300">Flow 75% · Hard 40%</td>
                        <td className="py-3 px-4">Churn đột biến &gt; 8% tại 1 màn</td>
                        <td className="py-3 px-4">Tăng +2 lượt hoặc giảm 2 mục tiêu trên Balance Sheet (A/B Test 50/50).</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-semibold text-[#F7F3EA]">ARPDAU &amp; Conversion</td>
                        <td className="py-3 px-4 font-mono-num text-amber-300">$0.18 · 3.2% Payers</td>
                        <td className="py-3 px-4">Coin Inflation (Tồn kho quá cao)</td>
                        <td className="py-3 px-4">Cân lại Sink/Source: thêm gói Booster tiêu Xu hoặc điều chỉnh thưởng màn.</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-semibold text-[#F7F3EA]">Session Length / DAU</td>
                        <td className="py-3 px-4 font-mono-num text-amber-300">2.8 phiên · 14 phút</td>
                        <td className="py-3 px-4">Thời lượng giảm sau tuần 1</td>
                        <td className="py-3 px-4">Kích hoạt chuỗi LiveOps cuối tuần và sự kiện Streak thưởng Booster.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Live Session Telemetry Strip */}
                <div className="p-4 bg-[#10161E] border border-white/10 rounded-xl flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-[#F7F3EA]">Dữ liệu Playtest trực tiếp từ phiên Demo hiện tại</p>
                    <p className="text-[#A8A095] mt-0.5">
                      {totalAttempts > 0
                        ? `Đã ghi nhận ${totalAttempts} lượt chơi thử · Tỉ lệ thắng thực tế ${sessionWinRate}% · Đã đúc ${totalSpecials} Gốm Đặc Biệt.`
                        : 'Chưa có lượt chơi hoàn tất — hãy chơi thử 1 màn Demo để xem dữ liệu Telemetry tự động cập nhật tại đây.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('BALANCING')}
                    className="px-3.5 py-2 text-xs font-medium bg-[#18202C] hover:bg-[#222D3D] border border-white/12 rounded-lg text-amber-300 cursor-pointer whitespace-nowrap"
                  >
                    Mở KPI Simulator
                  </button>
                </div>
              </div>
            )}

            {/* SLIDE 6: AGILE & PRODUCTION PIPELINE */}
            {slideIdx === 6 && (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-medium text-amber-400 mb-2">
                    07. Agile Workflow, Tooling &amp; Cross-Functional Collaboration
                  </p>
                  <h2 className="font-display text-3xl font-bold text-[#F7F3EA] [text-wrap:balance]">
                    Quy trình triển khai tinh gọn giữa Design · Art · Dev · QA
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                  {[
                    {
                      step: '01. Spec & Sheet',
                      desc: 'Viết One-Pager GDD, thiết lập bảng cân bằng Google Sheets / CSV (Moves, Win Rate, Economy) sẵn sàng import.',
                    },
                    {
                      step: '02. Engine Prototype',
                      desc: 'Dựng màn bằng Level Editor, xuất JSON / Unity ScriptableObjects để Dev không cần hardcode thông số.',
                    },
                    {
                      step: '03. Playtest & QA',
                      desc: 'Kiểm thử vòng kín nội bộ, thu thập phản hồi game feel, kiểm tra edge-case deadlock và mù màu.',
                    },
                    {
                      step: '04. Soft-Launch Iterate',
                      desc: 'Theo dõi phễu Level Funnel & D1/D7, chạy A/B test cân bằng độ khó trong Sprint tiếp theo.',
                    },
                  ].map((item) => (
                    <div key={item.step} className="p-4 bg-[#10161E] border border-white/10 rounded-xl space-y-2">
                      <p className="font-semibold text-amber-300">{item.step}</p>
                      <p className="text-[#C8C0B4] leading-relaxed">{item.desc}</p>
                    </div>
                  ))}
                </div>

                <div className="p-5 bg-[#18202C] rounded-xl grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                  <div>
                    <p className="font-semibold text-[#F7F3EA] mb-1.5">Phối hợp đa bộ phận (Cross-Team)</p>
                    <p className="text-[#B5AEA2] leading-relaxed">
                      Trao đổi trực tiếp với <strong>Art</strong> qua visual hierarchy &amp; asset spec (không che khuất playfield);
                      phối hợp với <strong>Unity Dev</strong> bằng cấu trúc dữ liệu sạch (LevelConfig / EconomyConfig tách rời logic);
                      đồng hành cùng <strong>QA &amp; UA</strong> để đồng bộ playable ad với trải nghiệm FTUE thực tế.
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-[#F7F3EA] mb-1.5">Bilingual Documentation (Vietnamese &amp; English)</p>
                    <p className="text-[#B5AEA2] leading-relaxed">
                      Toàn bộ thuật ngữ kỹ thuật, tên biến thông số, KPI sheet và tài liệu thiết kế được chuẩn hóa song ngữ,
                      sẵn sàng làm việc với đối tác phát hành quốc tế hoặc phân tích benchmark thị trường toàn cầu.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SLIDE 7: LIVE DEMO & SANDBOX CALLOUT */}
            {slideIdx === 7 && (
              <div className="max-w-2xl mx-auto text-center space-y-6 py-4">
                <p className="text-xs font-medium text-amber-400">
                  08. Live Playable Prototype &amp; Real-Time Balancing Sandbox
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F7F3EA] [text-wrap:balance]">
                  Trải nghiệm trực tiếp Sunstone &amp; chỉnh sửa thông số thời gian thực
                </h2>
                <p className="text-sm text-[#D6CFC2] leading-relaxed">
                  Mọi thông số bạn chỉnh trong <strong>Excel Balance Sheet</strong> (số lượt, số màu, thưởng xu, giá booster)
                  hoặc màn chơi tự vẽ trong <strong>Level Editor</strong> sẽ áp dụng ngay lập tức vào bản Demo chơi thử.
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onJumpToLevel(1)}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-amber-400 hover:bg-amber-300 text-[#12161E] rounded-lg cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Chơi thử từ Màn 1 (FTUE)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToLevel(5)}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium bg-[#18202C] hover:bg-[#222D3D] border border-white/12 text-[#F7F3EA] rounded-lg cursor-pointer"
                  >
                    <span>Thử Màn 5 (Hard Spike)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('BALANCING')}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium bg-[#18202C] hover:bg-[#222D3D] border border-white/12 text-amber-300 rounded-lg cursor-pointer"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>Mở Balance Sheet &amp; Level Editor</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Slide Footer Controls */}
          <div className="px-7 py-4 bg-[#10161E] border-t border-white/10 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
              disabled={slideIdx === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-white/10 bg-[#18202C] hover:bg-[#222D3D] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Slide trước</span>
            </button>

            <div className="flex items-center gap-1.5">
              {SLIDE_TITLES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Go to slide ${idx + 1}`}
                  onClick={() => setSlideIdx(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    slideIdx === idx ? 'w-6 bg-amber-400' : 'w-2 bg-white/20 hover:bg-white/40'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSlideIdx((i) => Math.min(totalSlides - 1, i + 1))}
              disabled={slideIdx === totalSlides - 1}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-amber-400 hover:bg-amber-300 text-[#12161E] font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>Slide tiếp</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
