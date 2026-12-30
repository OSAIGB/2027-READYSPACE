import { Download, Smartphone, X } from 'lucide-react';
import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showManualHint, setShowManualHint] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
      return;
    }
    setShowManualHint(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`rs-focus inline-flex items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
          compact
            ? 'min-h-[40px] px-3 py-2 text-xs bg-[#4F46E5] text-white hover:bg-[#4338CA]'
            : 'min-h-[44px] px-4 py-2 text-sm bg-[#4F46E5] text-white hover:bg-[#4338CA]'
        }`}
      >
        {isIOS ? <Smartphone className="h-4 w-4 shrink-0" /> : <Download className="h-4 w-4 shrink-0" />}
        <span>{isIOS ? 'Install iOS' : 'Install App'}</span>
      </button>

      {(showIOSGuide || showManualHint) && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install ReadySpace"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 border border-[#E5E3DC] shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-lg font-semibold text-[#111827]">
                {showIOSGuide ? 'Install on iPhone / iPad' : 'Install ReadySpace Offline'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowIOSGuide(false);
                  setShowManualHint(false);
                }}
                aria-label="Close install guide"
                className="rs-focus min-h-[40px] min-w-[40px] -mr-2 -mt-2 flex items-center justify-center rounded-lg text-[#4B5563] hover:bg-[#FAF9F6]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {showIOSGuide ? (
              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#4B5563] list-decimal pl-5">
                <li>Tap the <strong>Share</strong> icon in your Safari toolbar.</li>
                <li>Scroll down and choose <strong>Add to Home Screen</strong>.</li>
                <li>Launch ReadySpace offline anytime with zero extra data.</li>
              </ol>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-[#4B5563]">
                Open your browser menu (three dots or address-bar install icon) and select{' '}
                <strong>Install app</strong> or <strong>Add to Home screen</strong> so ReadySpace caches questions for offline study.
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setShowIOSGuide(false);
                setShowManualHint(false);
              }}
              className="rs-focus mt-5 w-full min-h-[44px] rounded-lg bg-[#4F46E5] text-white text-sm font-medium hover:bg-[#4338CA] transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
