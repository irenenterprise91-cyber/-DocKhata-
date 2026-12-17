import React from 'react';
import {
  BarChart3,
  FileSpreadsheet,
  CalendarDays,
  ShoppingCart,
  BookOpen,
  Palette,
  FolderOpen,
  Moon,
  Sun,
  Cloud,
  Users,
  Download,
  Upload,
  Globe,
  Settings
} from 'lucide-react';
import { RoomCollaborator } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  useBnDigits: boolean;
  setUseBnDigits: (val: boolean) => void;
  onOpenSettingsModal: () => void;
  onOpenDriveModal: () => void;
  onOpenCollabModal: () => void;
  onBackupJson: () => void;
  onRestoreJson: (e: React.ChangeEvent<HTMLInputElement>) => void;
  collabUsers: RoomCollaborator[];
  collabStatus: 'connected' | 'connecting' | 'disconnected';
  driveUserEmail?: string | null;
  onToast?: (msg: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  darkMode,
  setDarkMode,
  useBnDigits,
  setUseBnDigits,
  onOpenSettingsModal,
  onOpenDriveModal,
  onOpenCollabModal,
  onBackupJson,
  onRestoreJson,
  collabUsers,
  collabStatus,
  driveUserEmail,
  onToast,
}) => {
  const tabs = [
    { id: 'dashboard', label: '📊 ড্যাশবোর্ড', icon: BarChart3 },
    { id: 'summary', label: '📋 সারাংশ', icon: FileSpreadsheet },
    { id: 'annual', label: '📅 বার্ষিক রিপোর্ট', icon: CalendarDays },
    { id: 'order', label: '🛒 অর্ডার ফর্ম', icon: ShoppingCart },
    { id: 'ledger', label: '📖 পণ্যের খাতা', icon: BookOpen },
    { id: 'designer', label: '🎨 ডকুমেন্ট ডিজাইনার', icon: Palette },
    { id: 'gallery', label: '📂 ডকুমেন্টস', icon: FolderOpen },
  ];

  return (
    <header className="bg-gradient-to-r from-emerald-800 to-emerald-600 text-white sticky top-0 z-40 shadow-md print:hidden">
      <div className="max-w-[1550px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Brand Zone */}
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center font-bold text-lg shadow-inner">
            📦
          </div>
          <div>
            <div className="text-base font-bold tracking-tight leading-tight flex items-center gap-1.5">
              <span>স্টক খাতা ও ডিজাইনার</span>
              <span className="text-[10px] font-medium bg-emerald-950/40 text-emerald-200 px-1.5 py-0.5 rounded border border-emerald-400/30">
                PRO
              </span>
            </div>
            <div className="text-[11px] text-emerald-100/80 font-normal">
              স্মার্ট স্টক ম্যানেজমেন্ট ও কাস্টম ডকুমেন্ট স্টুডিও
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1 overflow-x-auto py-1 scrollbar-none max-w-full">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-white text-emerald-800 shadow-sm font-bold scale-[1.02]'
                    : 'bg-white/10 text-white/90 hover:bg-white/20 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Digit converter toggle */}
          <button
            onClick={() => setUseBnDigits(!useBnDigits)}
            title={useBnDigits ? 'ইংরেজি সংখ্যা চালু করুন' : 'বাংলা সংখ্যা চালু করুন'}
            className="flex items-center gap-1 bg-white/15 hover:bg-white/25 text-white px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{useBnDigits ? 'বাংলা' : 'English'}</span>
          </button>

          {/* Theme & Document Settings Modal trigger */}
          <button
            onClick={onOpenSettingsModal}
            className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer"
            title="ডকুমেন্ট কালার প্যালেট ও থিম সেটিংস"
          >
            <Palette className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">থিম সেটিংস</span>
          </button>
          <button
            onClick={onOpenCollabModal}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              collabStatus === 'connected'
                ? 'bg-emerald-900/60 text-emerald-200 border border-emerald-400/40 hover:bg-emerald-900'
                : 'bg-white/15 hover:bg-white/25 text-white'
            }`}
            title="লাইভ কোলাবরেশন রুম ও অনলাইন সদস্য"
          >
            <Users className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">লাইভ কোলাব</span>
            {collabUsers.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            )}
          </button>

          {/* Google Drive Sync */}
          <button
            onClick={onOpenDriveModal}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              driveUserEmail
                ? 'bg-blue-900/50 text-blue-200 border border-blue-400/40 hover:bg-blue-900/80'
                : 'bg-white/15 hover:bg-white/25 text-white'
            }`}
            title="গুগল ড্রাইভ ক্লাউড ব্যাকআপ ও রিস্টোর"
          >
            <Cloud className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">গুগল ড্রাইভ</span>
          </button>

          {/* Offline Backup JSON */}
          <button
            onClick={onBackupJson}
            className="flex items-center gap-1 bg-white/15 hover:bg-white/25 text-white px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer"
            title="অফলাইন ব্যাকআপ ফাইল ডাউনলোড করুন (.json)"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">ব্যাকআপ</span>
          </button>

          {/* Offline Restore JSON */}
          <label
            className="flex items-center gap-1 bg-white/15 hover:bg-white/25 text-white px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer"
            title="ব্যাকআপ ফাইল থেকে ডেটা রিস্টোর করুন"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden md:inline">রিস্টোর</span>
            <input
              type="file"
              hidden
              accept=".json"
              onChange={onRestoreJson}
            />
          </label>

          {/* Install / Download App (PWA) */}
          <PWAInstallButton
            useBn={useBnDigits}
            onBackupJson={onBackupJson}
            onToast={onToast}
          />

          {/* Dark Mode toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition cursor-pointer"
            title={darkMode ? 'লাইট মোড' : 'ডার্ক মোড'}
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
};
