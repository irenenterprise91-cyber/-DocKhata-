import React, { useState } from 'react';
import {
  MonitorDown,
  Smartphone,
  Laptop,
  ExternalLink,
  Download,
  CheckCircle2,
  X,
  Share,
  WifiOff
} from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  useBn: boolean;
  onBackupJson?: () => void;
  onToast?: (msg: string) => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  useBn,
  onBackupJson,
  onToast
}) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Suppress install button when already running as an installed standalone app
  if (isInstalled) {
    return null;
  }

  const handlePrimaryClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        onToast?.(useBn ? 'সফটওয়্যার সফলভাবে ইনস্টল হয়েছে ✓' : 'App installed successfully ✓');
        return;
      }
    }
    setShowGuideModal(true);
  };

  const handleDownloadDesktopLauncher = () => {
    const appUrl = window.location.origin + window.location.pathname;
    const launcherHtml = `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="refresh" content="0; url=${appUrl}" />
  <title>ডকুমেন্ট খাতা ও ডিজাইনার (DocKhata)</title>
  <style>
    body { font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #ecfdf5; color: #064e3b; }
    .card { background: #fff; padding: 32px; border-radius: 16px; box-shadow: 0 10px 30px rgba(0,0,0,0.08); text-align: center; max-width: 420px; }
    a { display: inline-block; margin-top: 16px; padding: 12px 24px; background: #059669; color: #fff; text-decoration: none; border-radius: 10px; font-weight: 700; }
  </style>
</head>
<body>
  <div class="card">
    <h2>📦 স্টক খাতা ও ডকুমেন্ট ডিজাইনার</h2>
    <p>সফটওয়্যারটি চালু হচ্ছে... স্বয়ংক্রিয়ভাবে না খুললে নিচের বাটনে ক্লিক করুন।</p>
    <a href="${appUrl}">সফটওয়্যার চালু করুন</a>
  </div>
  <script>window.location.replace(${JSON.stringify(appUrl)});</script>
</body>
</html>`;

    const blob = new Blob([launcherHtml], { type: 'text/html;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'DocKhata-Software.html';
    link.click();
    URL.revokeObjectURL(link.href);
    onToast?.(
      useBn
        ? 'ডেস্কটপ লঞ্চার (DocKhata-Software.html) ডাউনলোড হয়েছে ✓'
        : 'Desktop launcher downloaded ✓'
    );
  };

  return (
    <>
      <button
        onClick={handlePrimaryClick}
        title={useBn ? 'পিসি বা মোবাইলে সফটওয়্যারটি ইনস্টল ও ডাউনলোড করুন' : 'Install or Download App'}
        className="flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 px-2.5 py-1.5 rounded-lg text-xs font-bold shadow-sm transition cursor-pointer"
      >
        <MonitorDown className="w-3.5 h-3.5" />
        <span>{useBn ? 'অ্যাপ ডাউনলোড' : 'Install App'}</span>
      </button>

      {showGuideModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 print:hidden text-slate-900 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-5 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
                  <MonitorDown className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    {useBn ? 'সফটওয়্যার ডাউনলোড ও ইনস্টল' : 'Download & Install DocKhata'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {useBn
                      ? 'অফলাইনে ব্যবহারের জন্য কম্পিউটার বা মোবাইলে অ্যাপ হিসেবে সেটআপ করুন'
                      : 'Install on Desktop or Mobile for fast offline access'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 1-Click Native PWA Install when available */}
            {isInstallable && (
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{useBn ? 'আপনার ডিভাইসে সরাসরি ইনস্টল করার জন্য প্রস্তুত!' : 'Ready for 1-click install!'}</span>
                </div>
                <button
                  onClick={async () => {
                    const ok = await install();
                    if (ok) {
                      setShowGuideModal(false);
                      onToast?.(useBn ? 'সফটওয়্যার সফলভাবে ইনস্টল হয়েছে ✓' : 'App installed ✓');
                    }
                  }}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow cursor-pointer"
                >
                  <MonitorDown className="w-4 h-4" />
                  <span>{useBn ? 'এখনই অ্যাপ ইনস্টল করুন' : 'Install App Now'}</span>
                </button>
              </div>
            )}

            {/* Open outside iframe notice if running in embedded preview */}
            {!isInstallable && isInIframe && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-2.5">
                <div className="text-xs font-bold text-amber-900 dark:text-amber-300">
                  {useBn
                    ? 'সরাসরি অ্যাপ ইনস্টল করতে নতুন ব্রাউজার ট্যাবে খুলুন'
                    : 'Open in a new browser tab to install directly'}
                </div>
                <p className="text-[11px] text-amber-800 dark:text-amber-200/80 leading-relaxed">
                  {useBn
                    ? 'প্রিভিউ ফ্রেমের ভেতর থেকে ব্রাউজার সরাসরি ইনস্টল পপআপ দেখায় না। নিচের বাটনে ক্লিক করে নতুন ট্যাবে খুললে ১ ক্লিকেই পিসি বা মোবাইলে ইনস্টল করতে পারবেন।'
                    : 'Browsers restrict direct PWA installation inside embedded frames. Open in a full tab to enable 1-click installation.'}
                </p>
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold transition shadow-xs"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{useBn ? 'নতুন ট্যাবে খুলুন' : 'Open in New Tab'}</span>
                </a>
              </div>
            )}

            {/* Platform Instructions */}
            <div className="space-y-3">
              {isIOS ? (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2 text-xs">
                  <div className="font-bold flex items-center gap-1.5 text-slate-900 dark:text-white">
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                    <span>{useBn ? 'iPhone / iPad (Safari) ইনস্টল নির্দেশিকা:' : 'Install on iPhone / iPad:'}</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-slate-600 dark:text-slate-300 text-[11px]">
                    <li className="flex items-center gap-1">
                      <span>{useBn ? 'Safari-এর নিচে বা উপরে Share' : 'Tap the Share button'}</span>
                      <Share className="w-3.5 h-3.5 inline text-blue-500" />
                      <span>{useBn ? 'বাটনে ট্যাপ করুন।' : 'in Safari toolbar.'}</span>
                    </li>
                    <li>
                      {useBn
                        ? 'নিচে স্ক্রল করে "Add to Home Screen"-এ ট্যাপ করুন ও Add চাপুন।'
                        : 'Scroll down and tap "Add to Home Screen", then tap Add.'}
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-1.5">
                    <div className="font-bold flex items-center gap-1.5 text-slate-900 dark:text-white">
                      <Laptop className="w-4 h-4 text-emerald-600" />
                      <span>{useBn ? 'কম্পিউটার (Windows / Mac)' : 'Desktop (Chrome / Edge)'}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                      {useBn
                        ? 'Chrome বা Edge ব্রাউজারের অ্যাড্রেস বারের ডানদিকে ইনস্টল (⊕) আইকনে ক্লিক করুন, অথবা মেনু থেকে "Install DocKhata" নির্বাচন করুন।'
                        : 'Click the Install (⊕) icon in the address bar or choose "Install DocKhata" from the browser menu.'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-1.5">
                    <div className="font-bold flex items-center gap-1.5 text-slate-900 dark:text-white">
                      <Smartphone className="w-4 h-4 text-emerald-600" />
                      <span>{useBn ? 'মোবাইল (Android / iPhone)' : 'Mobile (Android / iOS)'}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                      {useBn
                        ? 'Chrome মেনু (⋮) থেকে "Add to Home screen / Install app" অথবা iPhone Safari Share থেকে "Add to Home Screen" চাপুন।'
                        : 'Tap Chrome menu (⋮) → "Install app", or Safari Share → "Add to Home Screen".'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Direct File Downloads (Desktop Launcher + Full Data Backup) */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {useBn ? 'সরাসরি ফাইল ডাউনলোড অপশন:' : 'Direct File Downloads:'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  onClick={handleDownloadDesktopLauncher}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-700 dark:hover:bg-slate-600 text-white text-xs font-bold transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{useBn ? 'ডেস্কটপ লঞ্চার (.html)' : 'Desktop Launcher (.html)'}</span>
                </button>

                {onBackupJson && (
                  <button
                    onClick={() => {
                      onBackupJson();
                    }}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{useBn ? 'অফলাইন ডেটা ব্যাকআপ (.json)' : 'Full Data Backup (.json)'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC<{ useBn?: boolean }> = ({ useBn = true }) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white shadow-lg print:hidden">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>
        {useBn
          ? 'অফলাইন মোড — সংরক্ষিত ডেটা ও অ্যাপ অফলাইনে চালু আছে'
          : 'Offline Mode — Cached app & local data active.'}
      </span>
    </div>
  );
};
