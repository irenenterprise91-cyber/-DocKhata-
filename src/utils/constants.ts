import { Product, CustomDocument } from '../types';

export const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
export const MONTH_NAMES_BN = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
];

export const MONTH_NAMES_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export function toBnDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

export function toEnDigits(value: string | number): string {
  return String(value).replace(/[০-৯]/g, (d) => String(BENGALI_DIGITS.indexOf(d)));
}

export function parseNum(v: unknown): number {
  if (typeof v === 'number') return isNaN(v) ? 0 : v;
  if (!v) return 0;
  const en = toEnDigits(String(v));
  const parsed = parseFloat(en);
  return isNaN(parsed) ? 0 : parsed;
}

export function formatNum(value: number, bn = true): string {
  const rounded = Math.round(value * 100) / 100;
  const formatted = rounded.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  return bn ? toBnDigits(formatted) : formatted;
}

export const INITIAL_PRODUCTS: Product[] = [
  {
    name: 'সানশাইন আটা - ১ কেজি',
    rate: 55,
    opening: 1576,
    minStock: 50,
    entries: [
      { date: '2026-01-10', inQty: 0, outQty: 479, remarks: 'খুচরা বিক্রয় চালান' },
      { date: '2026-02-10', inQty: 0, outQty: 24, remarks: 'পাইকারি সরবরাহ' },
      { date: '2026-03-10', inQty: 0, outQty: 246, remarks: 'নিয়মিত ডেলিভারি' },
      { date: '2026-04-10', inQty: 0, outQty: 521, remarks: 'ঈদের বিশেষ সাপ্লাই' },
      { date: '2026-05-10', inQty: 1440, outQty: 0, remarks: 'মিল থেকে নতুন চালান জমা' }
    ]
  },
  {
    name: 'সানশাইন আটা - ২ কেজি',
    rate: 110,
    opening: 876,
    minStock: 40,
    entries: [{ date: '2026-01-10', inQty: 0, outQty: 95, remarks: 'ক্যাশ মেমো #১০২' }]
  },
  {
    name: 'সানশাইন আটা - ৫ কেজি',
    rate: 270,
    opening: 192,
    minStock: 20,
    entries: [{ date: '2026-01-10', inQty: 0, outQty: 25, remarks: 'ডেলিভারি চালান' }]
  },
  { name: 'সানশাইন আটা - ২৫ কেজি', rate: 1300, opening: 80, minStock: 15, entries: [] },
  { name: 'সানশাইন ব্রাউন আটা - ১ কেজি', rate: 65, opening: 120, minStock: 20, entries: [] },
  { name: 'সানশাইন ময়দা - ১ কেজি', rate: 65, opening: 350, minStock: 30, entries: [] },
  { name: 'সানশাইন ময়দা - ২৫ কেজি', rate: 1550, opening: 45, minStock: 10, entries: [] },
  { name: 'সানশাইন সুজি - ৫০০ গ্রাম', rate: 45, opening: 210, minStock: 25, entries: [] },
  { name: 'সানশাইন মসুর ডাল - ৫০০ গ্রাম', rate: 70, opening: 180, minStock: 30, entries: [] },
  { name: 'সানশাইন মসুর ডাল - ১ কেজি', rate: 135, opening: 160, minStock: 25, entries: [] },
  { name: 'সানশাইন মুড়ি - ৪০০ গ্রাম', rate: 40, opening: 300, minStock: 40, entries: [] },
  { name: 'সানশাইন মুড়ি - ৫০০ গ্রাম', rate: 50, opening: 250, minStock: 35, entries: [] },
  { name: 'সানশাইন ভার্মিসেলি সেমাই - ২০০ গ্রাম', rate: 30, opening: 190, minStock: 30, entries: [] },
  { name: 'সানশাইন চিনিগুঁড়া চাল - ১ কেজি', rate: 145, opening: 220, minStock: 25, entries: [] },
  { name: 'সানশাইন সরিষার তেল - ২৫০ মিলি.', rate: 85, opening: 90, minStock: 15, entries: [] },
  { name: 'সানশাইন সরিষার তেল - ৫০০ মিলি.', rate: 165, opening: 110, minStock: 20, entries: [] },
  { name: 'সানশাইন সরিষার তেল - ১ লিটার', rate: 310, opening: 140, minStock: 25, entries: [
    { date: '2026-01-10', inQty: 0, outQty: 0, remarks: '' },
    { date: '2026-03-10', inQty: 0, outQty: 16, remarks: 'দোকান চালান' }
  ]},
  { name: 'সানশাইন সরিষার তেল - ৫ লিটার', rate: 1520, opening: 40, minStock: 10, entries: [] },
  { name: 'সানশাইন সয়াবিন তেল - ১ লিটার', rate: 185, opening: 310, minStock: 35, entries: [] },
  { name: 'সানশাইন সয়াবিন তেল - ৫ লিটার', rate: 910, opening: 75, minStock: 15, entries: [] }
];

export const DEFAULT_TEMPLATES: CustomDocument[] = [
  {
    id: 'tmpl-invoice-1',
    type: 'invoice',
    title: 'বিক্রয় চালান ও ইনভয়েস',
    docNumber: 'INV-2026-081',
    date: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    status: 'issued',
    company: {
      name: 'আইরিন এন্টারপ্রাইজ এন্ড ট্রেডার্স',
      tagline: 'গুণগত মানের নিত্যপ্রয়োজনীয় পণ্যের নির্ভরযোগ্য পরিবেশক',
      address: 'দোকান নং #১২, পাইকারি বাজার, ঢাকা-১২০৫',
      phone: '+৮৮০ ১৭০০-০০০০০০, ০১৮০০-০০০০০০',
      email: 'irenenterprise91@gmail.com',
      tradeLicense: 'TRAD/DNCC/021948',
      binVat: 'BIN: 001928475-0102'
    },
    client: {
      name: 'মেসার্স রহিম ট্রেডার্স',
      company: 'রহিম ডিপার্টমেন্টাল স্টোর',
      address: 'স্টেডিয়াম মার্কেট, মিরপুর-১, ঢাকা',
      phone: '০১৭২২-৩৩৪৪৫৫',
      email: 'rahimtraders@example.com',
      notes: 'পণ্য গ্রহণের পূর্বে মেমো ও প্যাকেজিং যাচাই করে নিন।'
    },
    columns: [
      { id: 'item', label: 'পণ্যের বিবরণ / আইটেম', type: 'text', align: 'left', width: '40%' },
      { id: 'qty', label: 'পরিমাণ', type: 'number', align: 'center', width: '12%' },
      { id: 'unit', label: 'একক', type: 'text', align: 'center', width: '10%' },
      { id: 'rate', label: 'দর (৳)', type: 'number', align: 'right', width: '18%' },
      { id: 'total', label: 'মোট টাকা (৳)', type: 'number', align: 'right', width: '20%', isCalculated: true }
    ],
    rows: [
      { id: 'r1', item: 'সানশাইন আটা - ২ কেজি', qty: 50, unit: 'ব্যাগ', rate: 110, total: 5500 },
      { id: 'r2', item: 'সানশাইন ময়দা - ১ কেজি', qty: 30, unit: 'প্যাকেট', rate: 65, total: 1950 },
      { id: 'r3', item: 'সানশাইন সয়াবিন তেল - ৫ লিটার', qty: 10, unit: 'বোতল', rate: 910, total: 9100 },
      { id: 'r4', item: 'সানশাইন চিনিগুঁড়া চাল - ১ কেজি', qty: 40, unit: 'প্যাকেট', rate: 145, total: 5800 }
    ],
    calculations: {
      taxRate: 5,
      discountType: 'flat',
      discountValue: 350,
      shippingFee: 200,
      paidAmount: 15000,
      autoSumTotal: true
    },
    style: {
      paperSize: 'a4',
      themeColor: 'emerald',
      showBorder: true,
      showWatermark: true,
      watermarkText: 'আইরিন এন্টারপ্রাইজ',
      showStamp: true,
      stampTitle: 'অনুমোদিত / VERIFIED',
      showQrCode: true,
      qrContent: 'INV-2026-081 | Total: 22200'
    },
    paymentInfo: {
      bkash: '০১৭০০-০০০০০০ (মার্চেন্ট)',
      nagad: '০১৮০০-০০০০০০ (পার্সোনাল)',
      bankName: 'ডাচ-বাংলা ব্যাংক লিমিটেড',
      accountNo: '১২০-১৫১-০২৯৪৬২',
      accountName: 'Iren Enterprise'
    },
    terms: '১. বিক্রিত মাল ফেরত নেওয়া হয় না।\n২. পণ্য পৌঁছানোর ৩ দিনের মধ্যে কোনো অসঙ্গতি থাকলে জানাতে হবে।\n৩. চেক বা অনলাইন ট্রান্সফারে মূল্য পরিশোধযোগ্য।',
    notes: 'আমাদের সাথে ব্যবসা করার জন্য ধন্যবাদ!',
    signatures: [
      { id: 'sig1', title: 'গ্রহণকারীর স্বাক্ষর', name: 'মেসার্স রহিম ট্রেডার্স' },
      { id: 'sig2', title: 'অনুমোদিত স্বাক্ষরকারী', name: 'আইরিন এন্টারপ্রাইজ' }
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'tmpl-cash-memo-2',
    type: 'cash_memo',
    title: 'ক্যাশ মেমো / রশিদ',
    docNumber: 'MEMO-504',
    date: new Date().toISOString().slice(0, 10),
    status: 'paid',
    company: {
      name: 'আইরিন এন্টারপ্রাইজ',
      tagline: 'দৈনন্দিন সেরা পণ্যের পাইকারি ও খুচরা ভাণ্ডার',
      address: 'চকবাজার রোড, ঢাকা',
      phone: '০১৭০০-১১২২৩৩',
      email: 'sales@irenenterprise.com',
      tradeLicense: 'TRAD-9921',
      binVat: 'BIN-10293'
    },
    client: {
      name: 'জনাব কাওসার আহমেদ',
      company: '',
      address: 'ধানমন্ডি, ঢাকা',
      phone: '০১৯১১-২২৩৩৪৪',
      email: '',
      notes: 'নগদ পরিশোধিত'
    },
    columns: [
      { id: 'item', label: 'বিবরণ', type: 'text', align: 'left', width: '50%' },
      { id: 'qty', label: 'পরিমাণ', type: 'number', align: 'center', width: '15%' },
      { id: 'rate', label: 'দর', type: 'number', align: 'right', width: '15%' },
      { id: 'total', label: 'মোট (৳)', type: 'number', align: 'right', width: '20%', isCalculated: true }
    ],
    rows: [
      { id: 'c1', item: 'সানশাইন সরিষার তেল - ১ লিটার', qty: 2, rate: 310, total: 620 },
      { id: 'c2', item: 'সানশাইন আটা - ৫ কেজি', qty: 1, rate: 270, total: 270 },
      { id: 'c3', item: 'সানশাইন মসুর ডাল - ১ কেজি', qty: 2, rate: 135, total: 270 }
    ],
    calculations: {
      taxRate: 0,
      discountType: 'flat',
      discountValue: 0,
      shippingFee: 0,
      paidAmount: 1160,
      autoSumTotal: true
    },
    style: {
      paperSize: 'pos_80mm',
      themeColor: 'slate',
      showBorder: true,
      showWatermark: false,
      watermarkText: 'PAID',
      showStamp: true,
      stampTitle: 'নগদ আদায় / PAID',
      showQrCode: true,
      qrContent: 'MEMO-504 | Paid: 1160 TK'
    },
    paymentInfo: {
      bkash: '০১৭০০-১১২২৩৩',
      nagad: '',
      bankName: '',
      accountNo: '',
      accountName: ''
    },
    terms: 'মূল মেমো ছাড়া কোনো অভিযোগ গৃহীত হইবে না।',
    notes: 'আবার আসবেন!',
    signatures: [
      { id: 's1', title: 'ক্যাশিয়ার', name: 'অফিস ক্যাশ' }
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'tmpl-stock-voucher-3',
    type: 'stock_ledger',
    title: 'স্টক রিসিভ ও ডেলিভারি ভাউচার',
    docNumber: 'STK-VR-2026',
    date: new Date().toISOString().slice(0, 10),
    status: 'delivered',
    company: {
      name: 'সানশাইন সেন্ট্রাল ওয়্যারহাউস',
      tagline: 'ইনভেন্টরি ও ওয়্যারহাউস ম্যানেজমেন্ট শাখা',
      address: 'তেজগাঁও শিল্প এলাকা, ঢাকা',
      phone: '০২৯৮৮০০১১',
      email: 'warehouse@sunshine.bd',
      tradeLicense: 'TRAD-WH-091',
      binVat: 'BIN-990022'
    },
    client: {
      name: 'ওয়াকিল হোসেন (স্টোর কিপার)',
      company: 'ব্রাঞ্চ-২ ডিপো',
      address: 'উত্তর বাড্ডা, ঢাকা',
      phone: '০১৭৫৫-৬৬৭৭৮৮',
      email: '',
      notes: 'গাড়ি নং: ঢাকা মেট্রো-ট ১১-৪২২১'
    },
    columns: [
      { id: 'item', label: 'পণ্যের নাম ও স্পেসিফিকেশন', type: 'text', align: 'left', width: '35%' },
      { id: 'prevStock', label: 'পূর্বের স্টক', type: 'number', align: 'right', width: '15%' },
      { id: 'received', label: 'নতুন জমা', type: 'number', align: 'right', width: '15%' },
      { id: 'issued', label: 'বিতরণ / ইস্যু', type: 'number', align: 'right', width: '15%' },
      { id: 'balance', label: 'বর্তমান ব্যালেন্স', type: 'number', align: 'right', width: '20%', isCalculated: true }
    ],
    rows: [
      { id: 'st1', item: 'সানশাইন আটা - ১ কেজি', prevStock: 1576, received: 1440, issued: 521, balance: 2495 },
      { id: 'st2', item: 'সানশাইন আটা - ২ কেজি', prevStock: 876, received: 500, issued: 95, balance: 1281 },
      { id: 'st3', item: 'সানশাইন সরিষার তেল - ১ লিটার', prevStock: 140, received: 200, issued: 16, balance: 324 }
    ],
    calculations: {
      taxRate: 0,
      discountType: 'flat',
      discountValue: 0,
      shippingFee: 0,
      paidAmount: 0,
      autoSumTotal: false
    },
    style: {
      paperSize: 'a4',
      themeColor: 'emerald',
      showBorder: true,
      showWatermark: true,
      watermarkText: 'ইনভেন্টরি ভেরিফাইড',
      showStamp: true,
      stampTitle: 'ওয়্যারহাউস সিলমোহর',
      showQrCode: true,
      qrContent: 'STK-VR-2026 | Stock Verified'
    },
    paymentInfo: {
      bkash: '',
      nagad: '',
      bankName: '',
      accountNo: '',
      accountName: ''
    },
    terms: 'লট নম্বর ও মেয়াদের তারিখ যাচাইপূর্বক আনলোড সম্পন্ন হয়েছে।',
    notes: 'সকল আইটেম ত্রুটিহীন অবস্থায় রিসিভ করা হয়েছে।',
    signatures: [
      { id: 'sig_w1', title: 'মাল প্রদানকারী (ইনচার্জ)', name: 'মো. রফিকুল ইসলাম' },
      { id: 'sig_w2', title: 'মাল গ্রহণকারী', name: 'ওয়াকিল হোসেন' }
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];
