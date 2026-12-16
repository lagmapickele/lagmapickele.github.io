import React, { useState } from 'react';
import { Check, Coins, Flame, Gem, Hammer, Heart, Shuffle, ShoppingBag, X } from 'lucide-react';
import { LIVEOPS_MILESTONES, SHOP_OFFERS } from '../data/defaultConfig';
import { PlayerProfile, ShopOffer } from '../types/game';

const LIVEOPS_BANNER_SRC = '/src/assets/images/sunstone_liveops_banner_1797066100880.jpg';

interface ShopModalProps {
  profile: PlayerProfile;
  onBuyOffer: (offer: ShopOffer) => { ok: boolean; message: string };
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({ profile, onBuyOffer, onClose }) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'boosters' | 'bundles'>('all');

  const filteredOffers = SHOP_OFFERS.filter((offer) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'boosters') return offer.category === 'boosters';
    return offer.category === 'bundles' || offer.category === 'currency';
  });

  const handleBuy = (offer: ShopOffer) => {
    const res = onBuyOffer(offer);
    setFeedback(res.message);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="In-Game Shop"
    >
      <div className="w-full max-w-2xl bg-[#141B24] border border-white/12 rounded-xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F7F3EA]">Cửa Hàng Lò Gốm (F2P Shop)</h2>
            <p className="text-xs text-[#A8A095] mt-0.5">
              Soft Currency Sink · Hard Currency Anchoring · Simulated IAP Demo
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shop"
            className="p-2 text-[#A8A095] hover:text-white rounded-lg hover:bg-white/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Balance bar & Filter */}
        <div className="px-6 py-3 bg-[#10161E] border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-xs font-mono-num">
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
              {profile.hearts}/{profile.maxHearts} Tim
            </span>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#18202C] rounded-lg">
            {(['all', 'boosters', 'bundles'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === tab ? 'bg-amber-400 text-[#11151D]' : 'text-[#C8C0B4] hover:text-white'
                }`}
              >
                {tab === 'all' ? 'Tất cả' : tab === 'boosters' ? 'Vật phẩm (Xu/Ngọc)' : 'Gói IAP Demo'}
              </button>
            ))}
          </div>
        </div>

        {/* Offers */}
        <div className="p-6 overflow-y-auto space-y-3">
          {feedback && (
            <div className="px-4 py-2.5 text-xs text-amber-200 bg-amber-500/10 border border-amber-400/25 rounded-lg">
              {feedback}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {filteredOffers.map((offer) => (
              <div
                key={offer.id}
                className="p-4 bg-[#18202C] border border-white/10 rounded-lg flex flex-col justify-between gap-4"
              >
                <div>
                  {offer.highlightTag && (
                    <p className="text-[11px] font-medium text-amber-400 mb-1">{offer.highlightTag}</p>
                  )}
                  <h3 className="text-sm font-semibold text-[#F7F3EA]">{offer.name}</h3>
                  <p className="text-xs text-[#A8A095] mt-1 leading-relaxed">{offer.subtitle}</p>
                  <div className="flex flex-wrap items-center gap-3 mt-3 text-xs font-mono-num text-[#E5DEC9]">
                    {offer.grants.coins && <span>+{offer.grants.coins} Xu</span>}
                    {offer.grants.gems && <span>+{offer.grants.gems} Ngọc</span>}
                    {offer.grants.hammer && <span>+{offer.grants.hammer} Búa</span>}
                    {offer.grants.shuffle && <span>+{offer.grants.shuffle} Xáo</span>}
                    {offer.grants.hearts && <span>Full {offer.grants.hearts} Tim</span>}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleBuy(offer)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer bg-amber-400 hover:bg-amber-300 text-[#12161E]"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{offer.priceLabel}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

interface LiveOpsModalProps {
  profile: PlayerProfile;
  onClaimMilestone: (milestoneId: string) => void;
  onClose: () => void;
}

export const LiveOpsModal: React.FC<LiveOpsModalProps> = ({
  profile,
  onClaimMilestone,
  onClose,
}) => {
  const [bannerFailed, setBannerFailed] = useState(false);
  const maxFlames = LIVEOPS_MILESTONES[LIVEOPS_MILESTONES.length - 1].flamesRequired;
  const progressPct = Math.min(100, Math.round((profile.liveOpsFlames / maxFlames) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Solstice Kiln Rush LiveOps Event"
    >
      <div className="w-full max-w-xl bg-[#141B24] border border-white/12 rounded-xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
        {/* Generated LiveOps Event Artwork */}
        <div className="relative h-44 w-full bg-[#0E131A] overflow-hidden shrink-0">
          {!bannerFailed ? (
            <img
              src={LIVEOPS_BANNER_SRC}
              alt="Solstice Kiln Rush LiveOps lantern artwork"
              referrerPolicy="no-referrer"
              onError={() => setBannerFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-[radial-gradient(circle_at_50%_40%,#422c14_0%,#0d1219_75%)]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#141B24] via-[#141B24]/35 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close LiveOps event"
            className="absolute top-3 right-3 p-2 bg-[#0D1219]/80 text-[#E5DEC9] hover:text-white rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="absolute bottom-3 left-6 right-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs text-amber-300 font-medium">LiveOps 72h Milestone Event · D7 Retention Driver</p>
              <h2 className="font-display text-2xl font-bold text-[#F7F3EA]">Lễ Hội Nhật Thực (Solstice Rush)</h2>
            </div>
            <div className="text-right font-mono-num text-xs text-[#E5DEC9]">
              <span className="inline-flex items-center gap-1 text-amber-300 font-semibold text-sm">
                <Flame className="w-4 h-4" />
                {profile.liveOpsFlames} / {maxFlames}
              </span>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          <div>
            <div className="flex items-center justify-between text-xs text-[#C8C0B4] mb-2">
              <span>Tích lũy Tia Lửa bằng cách phá gạch gốm và vượt màn trong sự kiện</span>
              <span className="font-mono-num text-amber-300">{progressPct}%</span>
            </div>
            <div className="h-2.5 w-full bg-[#0D1219] rounded-full overflow-hidden border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {LIVEOPS_MILESTONES.map((m) => {
              const unlocked = profile.liveOpsFlames >= m.flamesRequired;
              const claimed = profile.claimedMilestones.includes(m.id);

              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-4 px-4 py-3 bg-[#18202C] border border-white/10 rounded-lg"
                >
                  <div>
                    <p className="text-sm font-medium text-[#F7F3EA]">{m.label}</p>
                    <p className="text-xs text-[#A8A095] font-mono-num mt-0.5">
                      Yêu cầu: {m.flamesRequired} Tia Lửa · Phần thưởng: +{m.amount}{' '}
                      {m.rewardType === 'coins'
                        ? 'Xu'
                        : m.rewardType === 'gems'
                        ? 'Ngọc'
                        : m.rewardType === 'hammer'
                        ? 'Búa Lò'
                        : 'Xáo Bàn'}
                    </p>
                  </div>

                  {claimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 whitespace-nowrap">
                      <Check className="w-4 h-4" />
                      Đã nhận
                    </span>
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => onClaimMilestone(m.id)}
                      className="px-4 py-2 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#12161E] rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      Nhận thưởng
                    </button>
                  ) : (
                    <span className="text-xs text-[#8A8378] font-mono-num whitespace-nowrap">
                      Còn {m.flamesRequired - profile.liveOpsFlames} lửa
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-[#A8A095]">
            <span className="inline-flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <Hammer className="w-3.5 h-3.5 text-amber-400" /> Búa: {profile.boosters.hammer}
              </span>
              <span className="inline-flex items-center gap-1">
                <Shuffle className="w-3.5 h-3.5 text-amber-400" /> Xáo: {profile.boosters.shuffle}
              </span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-amber-300 hover:text-amber-200 font-medium cursor-pointer"
            >
              Quay lại bàn chơi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
