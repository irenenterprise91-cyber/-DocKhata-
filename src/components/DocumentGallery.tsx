import React, { useState } from 'react';
import {
  FileText,
  Search,
  Plus,
  Trash2,
  Copy,
  Printer,
  Calendar,
  DollarSign
} from 'lucide-react';
import { CustomDocument } from '../types';
import { toBnDigits, formatNum } from '../utils/constants';

interface DocumentGalleryProps {
  documents: CustomDocument[];
  onOpenDoc: (doc: CustomDocument) => void;
  onNewDoc: () => void;
  onDuplicateDoc: (doc: CustomDocument) => void;
  onDeleteDoc: (docId: string) => void;
  useBn: boolean;
  currencySymbol?: string;
}

export const DocumentGallery: React.FC<DocumentGalleryProps> = ({
  documents,
  onOpenDoc,
  onNewDoc,
  onDuplicateDoc,
  onDeleteDoc,
  useBn,
  currencySymbol = '৳'
}) => {
  const [filterType, setFilterType] = useState<string>('all');
  const [search, setSearch] = useState<string>('');

  const d = (v: string | number) => (useBn ? toBnDigits(v) : String(v));
  const f = (v: number) => formatNum(v, useBn);

  const getTypeLabel = (type: CustomDocument['type']) => {
    if (!useBn) return type.replace(/_/g, ' ');
    switch (type) {
      case 'invoice': return 'চালান / ইনভয়েস';
      case 'cash_memo': return 'ক্যাশ মেমো';
      case 'stock_ledger': return 'স্টক ভাউচার';
      case 'quotation': return 'কোটেশন';
      case 'delivery_chalan': return 'ডেলিভারি চালান';
      case 'letterhead': return 'লেটারহেড';
      default: return 'কাস্টম';
    }
  };

  const filtered = documents.filter((doc) => {
    if (filterType === 'other') {
      if (['invoice', 'cash_memo', 'stock_ledger'].includes(doc.type)) return false;
    } else if (filterType !== 'all' && doc.type !== filterType) {
      return false;
    }
    if (
      search.trim() &&
      !doc.title.toLowerCase().includes(search.toLowerCase()) &&
      !doc.docNumber.toLowerCase().includes(search.toLowerCase()) &&
      !doc.client.name.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder={useBn ? 'ডকুমেন্ট খুঁজুন...' : 'Search documents...'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-700 p-1 rounded-lg text-xs font-semibold flex-wrap">
            {[
              { id: 'all', label: useBn ? 'সকল' : 'All' },
              { id: 'invoice', label: useBn ? 'চালান' : 'Invoices' },
              { id: 'cash_memo', label: useBn ? 'মেমো' : 'Memos' },
              { id: 'stock_ledger', label: useBn ? 'স্টক ভাউচার' : 'Stock' },
              { id: 'other', label: useBn ? 'অন্যান্য' : 'Other' },
            ].map((ft) => (
              <button
                key={ft.id}
                onClick={() => setFilterType(ft.id)}
                className={`px-3 py-1 rounded-md transition cursor-pointer ${
                  filterType === ft.id
                    ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {ft.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <button
            onClick={onNewDoc}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{useBn ? 'নতুন ডকুমেন্ট তৈরি করুন' : 'Create New Document'}</span>
          </button>
        </div>
      </div>

      {/* Grid of Documents */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 p-12 rounded-xl border border-slate-200 dark:border-slate-700 text-center space-y-3">
          <FileText className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
          <div className="text-sm font-semibold text-slate-600 dark:text-slate-400">
            {useBn ? 'কোনো ডকুমেন্ট পাওয়া যায়নি' : 'No documents found'}
          </div>
          <button
            onClick={onNewDoc}
            className="px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
          >
            {useBn ? 'প্রথম ডকুমেন্ট তৈরি করুন' : 'Create First Document'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const subtotal = item.rows.reduce((sum, r) => {
              const rowTot = Number(r.total);
              if (rowTot > 0) return sum + rowTot;
              return sum + (Number(r.qty || 0) * Number(r.rate || 0));
            }, 0);

            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-400 shadow-sm hover:shadow transition p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                      {getTypeLabel(item.type)}
                    </span>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {d(item.date)}
                    </span>
                  </div>

                  <h3
                    onClick={() => onOpenDoc(item)}
                    className="font-bold text-base text-slate-900 dark:text-white cursor-pointer hover:text-emerald-600 hover:underline leading-tight"
                  >
                    {item.title}
                  </h3>

                  <div className="text-xs text-slate-500 font-medium mt-1">
                    {useBn ? 'নম্বর:' : 'No:'} <b className="text-slate-700 dark:text-slate-300 tabular-nums">{d(item.docNumber)}</b>
                  </div>

                  {item.client.name && (
                    <div className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-1">
                      {useBn ? 'গ্রাহক:' : 'Client:'} <span className="font-semibold">{item.client.name}</span>
                    </div>
                  )}

                  <div className="mt-3 py-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center justify-between text-xs">
                    <span className="text-slate-500">{useBn ? 'আইটেম সংখ্যা:' : 'Items:'} {d(item.rows.length)}</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {currencySymbol} {f(subtotal)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-700 mt-2">
                  <button
                    onClick={() => onOpenDoc(item)}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer flex-1"
                  >
                    {useBn ? 'সম্পাদনা করুন' : 'Edit'}
                  </button>

                  <button
                    onClick={() => onDuplicateDoc(item)}
                    className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                    title={useBn ? 'অনুলিপি তৈরি করুন' : 'Duplicate'}
                  >
                    <Copy className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => {
                      onOpenDoc(item);
                      setTimeout(() => window.print(), 200);
                    }}
                    className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                    title={useBn ? 'প্রিন্ট' : 'Print'}
                  >
                    <Printer className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => onDeleteDoc(item.id)}
                    className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    title={useBn ? 'মুছুন' : 'Delete'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
