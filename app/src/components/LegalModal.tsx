import React, { useState } from 'react';
import { X } from 'lucide-react';

interface LegalModalProps {
  onClose: () => void;
}

/**
 * AdSense-compliant Privacy Policy (including Google AdSense cookie disclosure),
 * Terms of Use, and About/Contact modal required for Google AdSense site approval.
 */
export const LegalModal: React.FC<LegalModalProps> = ({ onClose }) => {
  const [tab, setTab] = useState<'privacy' | 'terms' | 'about'>('privacy');

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Privacy Policy, Terms, and Publisher Info"
    >
      <div className="w-full max-w-2xl bg-[#141B24] border border-white/12 rounded-xl overflow-hidden shadow-2xl max-h-[88vh] flex flex-col">
        <div className="px-6 py-4 bg-[#10161E] border-b border-white/10 flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-[#F7F3EA]">
            Sunstone · Site Policies &amp; AdSense Disclosure
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal information"
            className="p-1.5 text-[#A8A095] hover:text-white rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 bg-[#10161E]/60 border-b border-white/10 flex items-center gap-2">
          {(
            [
              { id: 'privacy', label: 'Privacy Policy' },
              { id: 'terms', label: 'Terms of Use' },
              { id: 'about', label: 'About & Contact' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                tab === item.id
                  ? 'bg-amber-400 text-[#12161E] font-semibold'
                  : 'text-[#C8C0B4] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="p-6 overflow-y-auto text-xs text-[#D6CFC2] leading-relaxed space-y-4">
          {tab === 'privacy' && (
            <>
              <h3 className="text-sm font-semibold text-[#F7F3EA]">
                Privacy Policy &amp; Google AdSense Advertising Disclosure
              </h3>
              <p>
                Sunstone is an open-access browser puzzle game. Game progress (completed levels,
                star ratings, coins, gems, and settings) is stored locally on your device using
                browser <code>localStorage</code> and is not sold to third parties.
              </p>
              <p>
                <strong>Third-Party Advertising (Google AdSense):</strong> When deployed on a
                live domain with Google AdSense enabled, third-party vendors including Google use
                cookies to serve ads based on a user&apos;s prior visits to this website or other
                websites. Google&apos;s use of advertising cookies enables it and its partners to
                serve ads based on your visit to this site and/or other sites on the Internet.
              </p>
              <p>
                <strong>Opting Out of Personalized Advertising:</strong> Users may opt out of
                personalized advertising at any time by visiting Google Ads Settings (
                <span className="font-mono-num text-amber-300">adssettings.google.com</span>) or{' '}
                <span className="font-mono-num text-amber-300">aboutads.info</span>.
              </p>
              <p>
                <strong>Offline PWA Cache:</strong> This web app registers a service worker solely
                to cache static game assets so levels remain playable with intermittent
                connectivity.
              </p>
            </>
          )}

          {tab === 'terms' && (
            <>
              <h3 className="text-sm font-semibold text-[#F7F3EA]">Terms of Use</h3>
              <p>
                Sunstone is provided free for personal, non-commercial entertainment. Virtual
                currencies (Gold Coins, Sun Gems) and boosters earned or unlocked in-game hold no
                real-world monetary value and cannot be exchanged for cash.
              </p>
              <p>
                Rewarded and banner advertising spaces help keep all 108 levels open-access and
                free to play. Users agree not to automate clicks on advertisements or interfere
                with ad delivery scripts.
              </p>
            </>
          )}

          {tab === 'about' && (
            <>
              <h3 className="text-sm font-semibold text-[#F7F3EA]">About Sunstone &amp; Publisher Contact</h3>
              <p>
                Sunstone is an original 108-level Mediterranean ceramic cluster-puzzle web app
                designed for fast, accessible play across mobile and desktop browsers.
              </p>
              <p>
                For publisher inquiries, bug reports, or privacy requests, contact the site
                administrator via the repository or domain contact address listed in{' '}
                <code>ads.txt</code>.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
