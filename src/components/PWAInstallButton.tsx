import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-1.5 font-medium rounded-lg border border-amber-400/35 bg-[#18202C] hover:bg-[#222D3D] text-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-xs sm:text-sm'
        }`}
      >
        {isIOS ? <Smartphone className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
        <span>{isIOS ? 'Install on iOS' : 'Install App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install Sunstone Web App"
        >
          <div className="w-full max-w-md bg-[#141B24] border border-white/12 rounded-xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-xl font-bold text-[#F7F3EA]">
                Install Sunstone as an App
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="p-1.5 text-[#A8A095] hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="text-xs text-[#D6CFC2] leading-relaxed space-y-2">
                <p>1. Open this open-access URL in Safari on your iPhone or iPad.</p>
                <p>
                  2. Tap the <strong>Share</strong> icon in the Safari toolbar.
                </p>
                <p>
                  3. Scroll down and choose <strong>Add to Home Screen</strong> to play full-screen
                  offline.
                </p>
              </div>
            ) : (
              <div className="text-xs text-[#D6CFC2] leading-relaxed space-y-2">
                <p>
                  Sunstone includes a full Web App Manifest and offline Service Worker so players
                  can install it on Android, iOS, macOS, and Windows.
                </p>
                <p>
                  Open the app directly in a standalone browser tab (outside an embedded preview
                  frame) and click the browser&apos;s <strong>Install App</strong> icon in the
                  address bar—or use the native prompt automatically triggered on Android Chrome.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#12161E] rounded-lg cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-[#18202C] border border-amber-400/40 px-3.5 py-2 text-xs font-medium text-amber-200 shadow-lg">
      <WifiOff className="w-3.5 h-3.5 text-amber-400" />
      <span>Offline Mode — Playing cached 108-level build</span>
    </div>
  );
};
