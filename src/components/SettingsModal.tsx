import React, { useState } from 'react';
import {
  Palette,
  X,
  CheckCircle2,
  Sparkles,
  Sliders,
  ShieldCheck,
  Building,
  Eye,
  Check
} from 'lucide-react';
import {
  DOCUMENT_THEMES,
  DocumentThemeColor,
  DocumentThemeDefinition
} from '../utils/themePalettes';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTheme: DocumentThemeColor;
  onSelectTheme: (theme: DocumentThemeColor) => void;
  defaultPaperSize: 'a4' | 'letter' | 'pos_80mm' | 'memo_half';
  onChangeDefaultPaperSize: (size: 'a4' | 'letter' | 'pos_80mm' | 'memo_half') => void;
  currencySymbol: string;
  onChangeCurrencySymbol: (sym: string) => void;
  useBn: boolean;
  onToast: (msg: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  selectedTheme,
  onSelectTheme,
  defaultPaperSize,
  onChangeDefaultPaperSize,
  currencySymbol,
  onChangeCurrencySymbol,
  useBn,
  onToast
}) => {
  const [filterCategory, setFilterCategory] = useState<string>('all');

  if (!isOpen) return null;

  const allThemes = Object.values(DOCUMENT_THEMES);
  const activeThemeDef = DOCUMENT_THEMES[selectedTheme] || DOCUMENT_THEMES.navy;

  const filteredThemes = filterCategory === 'all'
    ? allThemes
    : filterCategory === 'featured'
    ? allThemes.filter((t) => ['navy', 'slate', 'rose'].includes(t.id))
    : allThemes.filter((t) => t.category.toLowerCase() === filterCategory.toLowerCase());

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 animate-in fade-in zoom-in-95 max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-xl shadow-xs">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <span>{useBn ? 'ডকুমেন্ট থিম ও কালার প্যালেট সেটিংস' : 'Document Theme & Color Palette'}</span>
                <span className="text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-700">
                  {useBn ? 'লাইভ প্রিভিউ' : 'Live Preview'}
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                {useBn
                  ? 'আপনার প্রস্তুতকৃত সকল চালান ও ডকুমেন্টের জন্য পছন্দের কালার প্যালেট নির্বাচন করুন'
                  : 'Select a customized color palette for your generated invoices and documents'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="py-4 space-y-6 overflow-y-auto flex-1 text-xs pr-1">
          {/* Quick Featured Presets (Professional Blue, Minimal Gray, Vibrant Red) */}
          <div className="bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
            <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>{useBn ? 'জনপ্রিয় প্যালেট দ্রুত প্রয়োগ:' : 'Featured Color Palettes:'}</span>
              </span>
              <span className="text-[10px] text-slate-500 font-normal">
                {useBn ? '১-ক্লিকে তাৎক্ষণিক প্রয়োগ' : 'Instant 1-click apply'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                {
                  id: 'navy' as DocumentThemeColor,
                  labelBn: 'প্রফেশনাল ব্লু',
                  labelEn: 'Professional Blue',
                  badge: 'Corporate',
                  color: '#1e3a8a',
                  desc: 'কর্পোরেট চালান ও হিসাব'
                },
                {
                  id: 'slate' as DocumentThemeColor,
                  labelBn: 'মিনিমাল গ্রে',
                  labelEn: 'Minimal Gray',
                  badge: 'Minimal',
                  color: '#334155',
                  desc: 'মার্জিত চারকোল লুক'
                },
                {
                  id: 'rose' as DocumentThemeColor,
                  labelBn: 'ভাইব্রেন্ট রেড',
                  labelEn: 'Vibrant Red',
                  badge: 'Bold',
                  color: '#be123c',
                  desc: 'দৃষ্টি-আকর্ষক সাহসী রূপ'
                }
              ].map((preset) => {
                const isActive = selectedTheme === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => {
                      onSelectTheme(preset.id);
                      onToast(useBn ? `"${preset.labelBn}" প্যালেট সক্রিয় করা হয়েছে ✓` : `"${preset.labelEn}" palette activated ✓`);
                    }}
                    className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-left transition cursor-pointer ${
                      isActive
                        ? 'border-emerald-600 bg-white dark:bg-slate-800 shadow-sm ring-2 ring-emerald-500/30'
                        : 'border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    <div
                      className="w-5 h-5 rounded-full shrink-0 shadow-sm border border-white flex items-center justify-center text-white"
                      style={{ backgroundColor: preset.color }}
                    >
                      {isActive && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-slate-900 dark:text-white text-xs truncate">
                        {useBn ? preset.labelBn : preset.labelEn}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">
                        {preset.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Document Preview Card */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-emerald-600" />
                <span>{useBn ? 'নির্বাচিত থিমে ডকুমেন্টের লাইভ নমুনা:' : 'Live Generated Document Preview:'}</span>
              </span>
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                {activeThemeDef.nameBn}
              </span>
            </div>

            {/* Mini Invoice Preview Card */}
            <div className="bg-white text-slate-900 rounded-lg p-3.5 shadow-sm border border-slate-200 space-y-2.5">
              {/* Mini Header */}
              <div className="flex items-center justify-between border-b pb-2 border-slate-200">
                <div className="flex items-center gap-2">
                  <div
                    className="w-6 h-6 rounded flex items-center justify-center font-bold text-white text-[11px]"
                    style={{ backgroundColor: activeThemeDef.primaryHex }}
                  >
                    📦
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-900">মেসার্স ডেমো এন্টারপ্রাইজ</div>
                    <div className="text-[9px] text-slate-500">ঢাকা, বাংলাদেশ | ফোন: ০১৭১০-০০০০০০</div>
                  </div>
                </div>
                <div
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${activeThemeDef.headerBg}`}
                >
                  ক্যাশ মেমো / ইনভয়েস
                </div>
              </div>

              {/* Mini Table */}
              <div className="rounded border border-slate-200 overflow-hidden text-[11px]">
                <div className={`grid grid-cols-12 px-2 py-1 font-bold ${activeThemeDef.tableHeaderBg}`}>
                  <div className="col-span-1 text-center">#</div>
                  <div className="col-span-6">পণ্যের বিবরণ</div>
                  <div className="col-span-2 text-center">পরিমাণ</div>
                  <div className="col-span-3 text-right">মূল্য ({currencySymbol})</div>
                </div>
                <div className="divide-y divide-slate-100">
                  <div className="grid grid-cols-12 px-2 py-1 text-slate-700">
                    <div className="col-span-1 text-center text-slate-400">১</div>
                    <div className="col-span-6 font-medium">সানশাইন আটা (৫০ কেজি)</div>
                    <div className="col-span-2 text-center">২ বস্তা</div>
                    <div className="col-span-3 text-right font-semibold">৪,৪০০</div>
                  </div>
                  <div className="grid grid-cols-12 px-2 py-1 text-slate-700 bg-slate-50/50">
                    <div className="col-span-1 text-center text-slate-400">২</div>
                    <div className="col-span-6 font-medium">খাটি সরিষার তেল (৫ লিটার)</div>
                    <div className="col-span-2 text-center">৩ বোতল</div>
                    <div className="col-span-3 text-right font-semibold">২,৮৫০</div>
                  </div>
                </div>
              </div>

              {/* Mini Footer / Total / Stamp */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <div
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-bold ${activeThemeDef.badgeStyle}`}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    <span>অনুমোদিত / VERIFIED</span>
                  </div>
                  <span className="text-[9px] text-slate-400">কাস্টম সিলমোহর সক্ষম</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 mr-1.5">সর্বমোট মূল্য:</span>
                  <span
                    className="font-extrabold text-xs px-2 py-0.5 rounded"
                    style={{
                      backgroundColor: activeThemeDef.primaryHex,
                      color: '#ffffff'
                    }}
                  >
                    {currencySymbol} ৭,২৫০
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 1: All Color Palettes Grid with filter tabs */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-800 dark:text-slate-200 text-sm flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-emerald-600" />
                <span>{useBn ? 'সকল কালার প্যালেটসমূহ:' : 'All Available Palettes:'}</span>
              </span>

              {/* Filter Tabs */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700/60 p-0.5 rounded-lg text-[10px] font-semibold">
                {[
                  { id: 'all', label: useBn ? 'সকল' : 'All' },
                  { id: 'featured', label: useBn ? 'প্রস্তাবিত' : 'Featured' },
                  { id: 'corporate', label: useBn ? 'কর্পোরেট' : 'Corporate' },
                  { id: 'minimal', label: useBn ? 'মিনিমাল' : 'Minimal' }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setFilterCategory(f.id)}
                    className={`px-2 py-1 rounded-md transition cursor-pointer ${
                      filterCategory === f.id
                        ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 font-bold shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {filteredThemes.map((theme: DocumentThemeDefinition) => {
                const isSelected = selectedTheme === theme.id;
                return (
                  <div
                    key={theme.id}
                    onClick={() => {
                      onSelectTheme(theme.id);
                      onToast(useBn ? `"${theme.nameBn}" থিম নির্বাচিত হয়েছে ✓` : `"${theme.nameEn}" theme applied ✓`);
                    }}
                    className={`relative p-3.5 rounded-xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30 shadow-md ring-2 ring-emerald-500/20'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-sm'
                    }`}
                  >
                    {/* Color Swatch & Category Badge */}
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5">
                          <div
                            className="w-5 h-5 rounded-full shadow-inner border border-white/50"
                            style={{ backgroundColor: theme.primaryHex }}
                          />
                          <div
                            className="w-3.5 h-3.5 rounded-full shadow-inner border border-white/50 -ml-1"
                            style={{ backgroundColor: theme.accentHex }}
                          />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                          {theme.category}
                        </span>
                      </div>

                      <div className="font-bold text-xs text-slate-900 dark:text-white leading-tight">
                        {theme.nameBn}
                      </div>

                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                        {theme.description}
                      </p>
                    </div>

                    {/* Preview Mini Strip */}
                    <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <div
                          className="h-2.5 w-12 rounded-sm"
                          style={{ backgroundColor: theme.primaryHex }}
                        />
                        <div
                          className="h-2.5 w-6 rounded-sm opacity-80"
                          style={{ backgroundColor: theme.accentHex }}
                        />
                      </div>

                      {isSelected ? (
                        <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{useBn ? 'সক্রিয়' : 'Active'}</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 group-hover:text-slate-600">
                          {useBn ? 'নির্বাচন করুন' : 'Select'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: General Document Format Defaults */}
          <div className="p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-emerald-600" />
              <span>{useBn ? 'ডিফল্ট পেপার সাইজ ও কারেন্সি সেটিংস:' : 'Default Layout & Currency:'}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {useBn ? 'ডিফল্ট পেপার সাইজ (পৃষ্ঠা আকার)' : 'Default Paper Size'}
                </label>
                <select
                  value={defaultPaperSize}
                  onChange={(e) => {
                    const nextSize = e.target.value as any;
                    onChangeDefaultPaperSize(nextSize);
                    onToast(useBn ? 'ডিফল্ট পেপার সাইজ সংরক্ষিত হয়েছে' : 'Paper size saved');
                  }}
                  className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="a4">A4 (স্ট্যান্ডার্ড অফিস সাইজ - 210 × 297 mm)</option>
                  <option value="letter">Letter (লেটার সাইজ - 8.5 × 11 in)</option>
                  <option value="pos_80mm">80mm POS Slip (ছোট থার্মাল রসিদ)</option>
                  <option value="memo_half">Half-Page Memo (অর্ধেক পাতা মেমো)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  {useBn ? 'মুদ্রা প্রতীক (Currency Symbol)' : 'Currency Symbol'}
                </label>
                <input
                  type="text"
                  value={currencySymbol}
                  onChange={(e) => onChangeCurrencySymbol(e.target.value)}
                  placeholder="৳"
                  className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-700">
          <span className="text-[11px] text-slate-500">
            {useBn
              ? '💡 থিম পরিবর্তন করলে বর্তমান ও ভবিষ্যতের সকল ডকুমেন্টে স্বয়ংক্রিয়ভাবে কার্যকর হবে।'
              : 'Themes apply immediately to active and newly created documents.'}
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg transition cursor-pointer shadow-xs"
          >
            {useBn ? 'সম্পন্ন করুন' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
};
