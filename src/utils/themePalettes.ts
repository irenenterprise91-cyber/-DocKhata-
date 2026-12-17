export type DocumentThemeColor =
  | 'navy'       // Professional Blue
  | 'slate'      // Minimal Gray
  | 'rose'       // Vibrant Red
  | 'emerald'    // Classic Emerald Green
  | 'amber'      // Warm Golden Amber
  | 'purple'     // Royal Regal Purple
  | 'teal'       // Modern Sea Teal
  | 'indigo'     // Corporate Indigo
  | 'monochrome'; // Executive Monochrome

export interface DocumentThemeDefinition {
  id: DocumentThemeColor;
  nameBn: string;
  nameEn: string;
  category: string;
  description: string;
  primaryHex: string;
  accentHex: string;
  headerBg: string;
  tableHeaderBg: string;
  accentText: string;
  lightBg: string;
  borderColor: string;
  stampStyle: string;
  badgeStyle: string;
}

export const DOCUMENT_THEMES: Record<DocumentThemeColor, DocumentThemeDefinition> = {
  navy: {
    id: 'navy',
    nameBn: 'প্রফেশনাল ব্লু (Professional Blue)',
    nameEn: 'Professional Blue',
    category: 'Corporate',
    description: 'কর্পোরেট প্রতিষ্ঠান, আইটি ও আধুনিক কনসাল্টিং চালানের জন্য আদর্শ',
    primaryHex: '#1e3a8a',
    accentHex: '#3b82f6',
    headerBg: 'bg-blue-900 text-white',
    tableHeaderBg: 'bg-blue-900 text-white',
    accentText: 'text-blue-800',
    lightBg: 'bg-blue-50',
    borderColor: 'border-blue-800',
    stampStyle: 'border-blue-800 text-blue-900',
    badgeStyle: 'bg-blue-100 text-blue-800 border-blue-300'
  },
  slate: {
    id: 'slate',
    nameBn: 'মিনিমাল গ্রে (Minimal Gray)',
    nameEn: 'Minimal Gray',
    category: 'Minimal',
    description: 'নিরহংকার, মার্জিত ও পরিচ্ছন্ন চারকোল আর্কিটেকচারাল লুক',
    primaryHex: '#334155',
    accentHex: '#64748b',
    headerBg: 'bg-slate-800 text-white',
    tableHeaderBg: 'bg-slate-800 text-white',
    accentText: 'text-slate-800',
    lightBg: 'bg-slate-100',
    borderColor: 'border-slate-700',
    stampStyle: 'border-slate-800 text-slate-800',
    badgeStyle: 'bg-slate-100 text-slate-800 border-slate-300'
  },
  rose: {
    id: 'rose',
    nameBn: 'ভাইব্রেন্ট রেড (Vibrant Red)',
    nameEn: 'Vibrant Red',
    category: 'Bold',
    description: 'দৃষ্টি-আকর্ষক, জরুরি নোটিশ ও সাহসী ব্র্যান্ডিং চালানের জন্য',
    primaryHex: '#be123c',
    accentHex: '#f43f5e',
    headerBg: 'bg-rose-800 text-white',
    tableHeaderBg: 'bg-rose-800 text-white',
    accentText: 'text-rose-800',
    lightBg: 'bg-rose-50',
    borderColor: 'border-rose-800',
    stampStyle: 'border-rose-800 text-rose-800',
    badgeStyle: 'bg-rose-100 text-rose-800 border-rose-300'
  },
  emerald: {
    id: 'emerald',
    nameBn: 'ক্লাসিক এমারেল্ড (Classic Emerald)',
    nameEn: 'Classic Emerald',
    category: 'Tradition',
    description: 'ঐতিহ্যবাহী স্টক খাতা, পাইকারি পরিবেশক ও খাদ্যপণ্যের পরিচিত সবুজ রূপ',
    primaryHex: '#065f46',
    accentHex: '#10b981',
    headerBg: 'bg-emerald-800 text-white',
    tableHeaderBg: 'bg-emerald-800 text-white',
    accentText: 'text-emerald-800',
    lightBg: 'bg-emerald-50',
    borderColor: 'border-emerald-700',
    stampStyle: 'border-emerald-700 text-emerald-800',
    badgeStyle: 'bg-emerald-100 text-emerald-800 border-emerald-300'
  },
  amber: {
    id: 'amber',
    nameBn: 'ওয়ার্ম গোল্ডেন (Warm Golden Amber)',
    nameEn: 'Warm Golden Amber',
    category: 'Luxury',
    description: 'প্রিমিয়াম রিটেইল, হস্তশিল্প, স্বর্ণালঙ্কার ও লাক্সারি পণ্যের মেমো',
    primaryHex: '#92400e',
    accentHex: '#f59e0b',
    headerBg: 'bg-amber-800 text-white',
    tableHeaderBg: 'bg-amber-800 text-white',
    accentText: 'text-amber-800',
    lightBg: 'bg-amber-50',
    borderColor: 'border-amber-800',
    stampStyle: 'border-amber-800 text-amber-800',
    badgeStyle: 'bg-amber-100 text-amber-800 border-amber-300'
  },
  purple: {
    id: 'purple',
    nameBn: 'রয়্যাল পার্পল (Royal Purple)',
    nameEn: 'Royal Purple',
    category: 'Luxury',
    description: 'অভিজাত আর্ট গ্যালারি, বুটিক ও ক্রিয়েটিভ এজেন্সির চালান',
    primaryHex: '#6b21a8',
    accentHex: '#a855f7',
    headerBg: 'bg-purple-900 text-white',
    tableHeaderBg: 'bg-purple-900 text-white',
    accentText: 'text-purple-800',
    lightBg: 'bg-purple-50',
    borderColor: 'border-purple-800',
    stampStyle: 'border-purple-800 text-purple-800',
    badgeStyle: 'bg-purple-100 text-purple-800 border-purple-300'
  },
  teal: {
    id: 'teal',
    nameBn: 'মডার্ন টিল (Modern Sea Teal)',
    nameEn: 'Modern Sea Teal',
    category: 'Modern',
    description: 'ফার্মাসিউটিক্যাল, স্বাস্থ্যসেবা ও ইকো-ফ্রেন্ডলি পণ্যের রসিদ',
    primaryHex: '#115e59',
    accentHex: '#14b8a6',
    headerBg: 'bg-teal-800 text-white',
    tableHeaderBg: 'bg-teal-800 text-white',
    accentText: 'text-teal-800',
    lightBg: 'bg-teal-50',
    borderColor: 'border-teal-700',
    stampStyle: 'border-teal-700 text-teal-800',
    badgeStyle: 'bg-teal-100 text-teal-800 border-teal-300'
  },
  indigo: {
    id: 'indigo',
    nameBn: 'কর্পোরেট ইন্ডিগো (Corporate Indigo)',
    nameEn: 'Corporate Indigo',
    category: 'Corporate',
    description: 'ফিনটেক, ব্যাংকিং ও এক্সিকিউটিভ বিজনেস রিপোর্ট',
    primaryHex: '#3730a3',
    accentHex: '#6366f1',
    headerBg: 'bg-indigo-900 text-white',
    tableHeaderBg: 'bg-indigo-900 text-white',
    accentText: 'text-indigo-800',
    lightBg: 'bg-indigo-50',
    borderColor: 'border-indigo-800',
    stampStyle: 'border-indigo-800 text-indigo-800',
    badgeStyle: 'bg-indigo-100 text-indigo-800 border-indigo-300'
  },
  monochrome: {
    id: 'monochrome',
    nameBn: 'এক্সিকিউটিভ ব্ল্যাক (Executive Black)',
    nameEn: 'Executive Monochrome',
    category: 'Minimal',
    description: 'হাই-কন্ট্রাস্ট ব্ল্যাক অ্যান্ড হোয়াইট প্রিন্টিং ও অফিসিয়াল নোটিস',
    primaryHex: '#09090b',
    accentHex: '#71717a',
    headerBg: 'bg-neutral-950 text-white',
    tableHeaderBg: 'bg-neutral-950 text-white',
    accentText: 'text-neutral-950',
    lightBg: 'bg-neutral-100',
    borderColor: 'border-neutral-900',
    stampStyle: 'border-neutral-900 text-neutral-950',
    badgeStyle: 'bg-neutral-100 text-neutral-900 border-neutral-400'
  }
};
