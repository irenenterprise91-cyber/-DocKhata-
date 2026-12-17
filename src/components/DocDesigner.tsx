import React, { useState } from 'react';
import {
  Printer,
  Save,
  Plus,
  Trash2,
  FileDown,
  Layout,
  QrCode,
  ShieldCheck,
  Building,
  User,
  Sliders,
  DollarSign,
  Palette,
  Eye,
  ShoppingBag,
  ArrowUp,
  ArrowDown,
  UploadCloud,
  CheckCircle2
} from 'lucide-react';
import { CustomDocument, DocumentColumn, DocumentRow, Product } from '../types';
import {
  DEFAULT_TEMPLATES,
  toBnDigits,
  formatNum,
  parseNum
} from '../utils/constants';
import { numberToWordsBn } from '../utils/numberToWordsBn';
import { DOCUMENT_THEMES, DocumentThemeColor } from '../utils/themePalettes';

interface DocDesignerProps {
  document: CustomDocument;
  stockProducts?: Product[];
  onUpdateDoc: (doc: CustomDocument) => void;
  onSaveToLibrary: (doc: CustomDocument) => void;
  useBn: boolean;
  currencySymbol?: string;
  onToast: (msg: string) => void;
}

export const DocDesigner: React.FC<DocDesignerProps> = ({
  document: doc,
  stockProducts = [],
  onUpdateDoc,
  onSaveToLibrary,
  useBn,
  currencySymbol = '৳',
  onToast
}) => {
  const [activeEditorTab, setActiveEditorTab] = useState<'company' | 'client' | 'items' | 'calc' | 'style' | 'terms'>('items');
  const [newColLabel, setNewColLabel] = useState('');
  const [newColType, setNewColType] = useState<'text' | 'number'>('text');
  const [fullPreview, setFullPreview] = useState(false);
  const [showAddFromStock, setShowAddFromStock] = useState(false);
  const [stockSearchQuery, setStockSearchQuery] = useState('');

  const f = (val: number) => formatNum(val, useBn);
  const d = (val: string | number) => (useBn ? toBnDigits(val) : String(val));

  // Calculate totals
  const subTotal = doc.rows.reduce((sum, row) => {
    // Look for total or rate * qty
    const totalField = parseNum(row.total);
    if (totalField > 0) return sum + totalField;
    const qty = parseNum(row.qty);
    const rate = parseNum(row.rate);
    return sum + (qty * rate);
  }, 0);

  const discountAmount =
    doc.calculations.discountType === 'percentage'
      ? (subTotal * doc.calculations.discountValue) / 100
      : doc.calculations.discountValue;

  const taxAmount = ((subTotal - discountAmount) * doc.calculations.taxRate) / 100;
  const grandTotal = Math.max(0, subTotal - discountAmount + taxAmount + doc.calculations.shippingFee);
  const dueAmount = Math.max(0, grandTotal - doc.calculations.paidAmount);

  // Template switch
  const handleLoadTemplate = (templateId: string) => {
    const tmpl = DEFAULT_TEMPLATES.find((t) => t.id === templateId);
    if (tmpl) {
      if (window.confirm(useBn ? 'এই টেমপ্লেটটি লোড করতে চান? বর্তমান পরিবর্তন প্রতিস্থাপিত হবে।' : 'Load this template? Current edits will be replaced.')) {
        onUpdateDoc({
          ...tmpl,
          id: 'doc-' + Date.now(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        onToast(useBn ? 'টেমপ্লেট সফলভাবে লোড হয়েছে ✓' : 'Template loaded ✓');
      }
    }
  };

  // Add Table Row
  const handleAddRow = () => {
    const newRowId = 'r-' + Date.now();
    const newRow: DocumentRow = { id: newRowId };
    doc.columns.forEach((col) => {
      newRow[col.id] = col.type === 'number' ? 0 : '';
    });
    onUpdateDoc({
      ...doc,
      rows: [...doc.rows, newRow],
      updatedAt: new Date().toISOString()
    });
  };

  // Delete Row
  const handleDeleteRow = (rowId: string) => {
    if (doc.rows.length <= 1) {
      onToast(useBn ? 'কমপক্ষে একটি লাইন থাকা আবশ্যক' : 'Must have at least one line');
      return;
    }
    onUpdateDoc({
      ...doc,
      rows: doc.rows.filter((r) => r.id !== rowId),
      updatedAt: new Date().toISOString()
    });
  };

  // Move row up/down
  const handleMoveRow = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= doc.rows.length) return;
    const newRows = [...doc.rows];
    const temp = newRows[index];
    newRows[index] = newRows[targetIndex];
    newRows[targetIndex] = temp;
    onUpdateDoc({
      ...doc,
      rows: newRows,
      updatedAt: new Date().toISOString()
    });
  };

  // Add product from Stock Khata directly into the table
  const handleAddStockProduct = (product: Product) => {
    const newRowId = 'r-' + Date.now();
    const newRow: DocumentRow = {
      id: newRowId,
      item: product.name,
      qty: 1,
      unit: 'পিস',
      rate: product.rate,
      total: product.rate
    };
    doc.columns.forEach((col) => {
      if (newRow[col.id] === undefined) {
        newRow[col.id] = col.type === 'number' ? 0 : '';
      }
    });

    onUpdateDoc({
      ...doc,
      rows: [...doc.rows, newRow],
      updatedAt: new Date().toISOString()
    });
    setShowAddFromStock(false);
    onToast(useBn ? `"${product.name}" আইটেম যোগ হয়েছে ✓` : `"${product.name}" added ✓`);
  };

  // Logo upload handler
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateDoc({
        ...doc,
        company: {
          ...doc.company,
          logoUrl: reader.result as string
        },
        updatedAt: new Date().toISOString()
      });
      onToast(useBn ? 'প্রতিষ্ঠানের লোগো আপলোড হয়েছে ✓' : 'Logo uploaded ✓');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Update cell in row
  const handleCellChange = (rowId: string, colId: string, value: string | number) => {
    const newRows = doc.rows.map((row) => {
      if (row.id !== rowId) return row;
      const updated = { ...row, [colId]: value };

      // Auto-calculate line total if qty & rate are present
      if (colId === 'qty' || colId === 'rate') {
        const qty = colId === 'qty' ? parseNum(value) : parseNum(row.qty);
        const rate = colId === 'rate' ? parseNum(value) : parseNum(row.rate);
        if (updated.total !== undefined) {
          updated.total = qty * rate;
        }
      }
      return updated;
    });

    onUpdateDoc({
      ...doc,
      rows: newRows,
      updatedAt: new Date().toISOString()
    });
  };

  // Add column
  const handleAddColumn = () => {
    if (!newColLabel.trim()) return;
    const colId = 'col_' + Date.now().toString(36);
    const newCol: DocumentColumn = {
      id: colId,
      label: newColLabel.trim(),
      type: newColType,
      align: newColType === 'number' ? 'right' : 'left',
      width: '15%'
    };

    const newRows = doc.rows.map((r) => ({
      ...r,
      [colId]: newColType === 'number' ? 0 : ''
    }));

    onUpdateDoc({
      ...doc,
      columns: [...doc.columns, newCol],
      rows: newRows,
      updatedAt: new Date().toISOString()
    });

    setNewColLabel('');
    onToast(useBn ? 'কলাম যুক্ত হয়েছে ✓' : 'Column added ✓');
  };

  // Delete column
  const handleDeleteColumn = (colId: string) => {
    if (doc.columns.length <= 2) {
      onToast(useBn ? 'কমপক্ষে দুইটি কলাম থাকা প্রয়োজন' : 'Keep at least 2 columns');
      return;
    }
    const newCols = doc.columns.filter((c) => c.id !== colId);
    onUpdateDoc({
      ...doc,
      columns: newCols,
      updatedAt: new Date().toISOString()
    });
    onToast(useBn ? 'কলাম মুছে ফেলা হয়েছে' : 'Column removed');
  };

  // Dynamic theme palette from utils
  const currentTheme = DOCUMENT_THEMES[doc.style.themeColor] || DOCUMENT_THEMES.emerald;
  const themeClasses = {
    headerBg: currentTheme.headerBg,
    accentText: currentTheme.accentText,
    border: currentTheme.borderColor,
    lightBg: currentTheme.lightBg,
    stamp: currentTheme.stampStyle,
    badge: currentTheme.badgeStyle
  };

  return (
    <div className="space-y-6">
      {/* Top action & Template selection toolbar */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
            {useBn ? 'টেমপ্লেট নির্বাচন:' : 'Templates:'}
          </span>
          {DEFAULT_TEMPLATES.map((tmpl) => (
            <button
              key={tmpl.id}
              onClick={() => handleLoadTemplate(tmpl.id)}
              className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition cursor-pointer"
            >
              {tmpl.title}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {stockProducts.length > 0 && (
            <button
              onClick={() => setShowAddFromStock(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-100 transition cursor-pointer"
              title="স্টক খাতার পণ্য সরাসরি চালানে যোগ করুন"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{useBn ? 'স্টক থেকে যোগ' : 'From Stock'}</span>
            </button>
          )}

          <button
            onClick={() => setFullPreview(!fullPreview)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-200 transition cursor-pointer"
            title={fullPreview ? 'এডিটর প্যানেল খুলুন' : 'শুধুমাত্র ডকুমেন্ট ফুল ভিউ দেখুন'}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>{fullPreview ? (useBn ? 'এডিটর দেখান' : 'Show Editor') : (useBn ? 'পূর্ণাঙ্গ ভিউ' : 'Full Preview')}</span>
          </button>

          <button
            onClick={() => {
              onSaveToLibrary(doc);
              onToast(useBn ? 'ডকুমেন্ট সংরক্ষণাগারে সেভ হয়েছে ✓' : 'Saved to Document Library ✓');
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-700 text-white hover:bg-emerald-800 transition cursor-pointer shadow-sm"
          >
            <Save className="w-4 h-4" />
            <span>{useBn ? 'সংরক্ষণ করুন' : 'Save'}</span>
          </button>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition cursor-pointer shadow-sm"
          >
            <Printer className="w-4 h-4" />
            <span>{useBn ? 'প্রিন্ট / PDF' : 'Print / PDF'}</span>
          </button>

          <button
            onClick={() => {
              const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
              const a = window.document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = `${doc.docNumber || 'document'}.json`;
              a.click();
              onToast(useBn ? 'টেমপ্লেট ফাইল ডাউনলোড হয়েছে ✓' : 'Template downloaded ✓');
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 transition cursor-pointer"
            title="ডকুমেন্ট ডেটা JSON ফাইলে এক্সপোর্ট করুন"
          >
            <FileDown className="w-4 h-4" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* Main Workspace Split: Settings Drawer & Live Document Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Document Control Panels (hidden in fullPreview) */}
        {!fullPreview && (
          <div className="lg:col-span-5 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden print:hidden">
          {/* Subtabs for Editor */}
          <div className="flex border-b border-slate-200 dark:border-slate-700 overflow-x-auto scrollbar-none text-xs font-semibold">
            {[
              { id: 'items', label: useBn ? 'আইটেম ও টেবিল' : 'Table', icon: Layout },
              { id: 'company', label: useBn ? 'প্রতিষ্ঠান' : 'Company', icon: Building },
              { id: 'client', label: useBn ? 'গ্রাহক' : 'Client', icon: User },
              { id: 'calc', label: useBn ? 'হিসাব/ভ্যাট' : 'Totals', icon: DollarSign },
              { id: 'style', label: useBn ? 'স্টাইল' : 'Style', icon: Palette },
              { id: 'terms', label: useBn ? 'শর্তাবলী' : 'Terms', icon: Sliders },
            ].map((st) => {
              const Icon = st.icon;
              return (
                <button
                  key={st.id}
                  onClick={() => setActiveEditorTab(st.id as any)}
                  className={`flex items-center gap-1 px-3 py-2.5 whitespace-nowrap border-b-2 cursor-pointer transition ${
                    activeEditorTab === st.id
                      ? 'border-emerald-600 text-emerald-700 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{st.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto">
            {/* 1. TABLE & ITEMS EDITOR */}
            {activeEditorTab === 'items' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {useBn ? 'ডকুমেন্ট শিরোনাম' : 'Document Title'}
                  </label>
                  <input
                    type="text"
                    value={doc.title}
                    onChange={(e) => onUpdateDoc({ ...doc, title: e.target.value })}
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'ডকুমেন্ট নং' : 'Doc No'}
                    </label>
                    <input
                      type="text"
                      value={doc.docNumber}
                      onChange={(e) => onUpdateDoc({ ...doc, docNumber: e.target.value, updatedAt: new Date().toISOString() })}
                      className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'অবস্থা (Status)' : 'Status'}
                    </label>
                    <select
                      value={doc.status}
                      onChange={(e) => onUpdateDoc({ ...doc, status: e.target.value as CustomDocument['status'], updatedAt: new Date().toISOString() })}
                      className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs font-semibold"
                    >
                      <option value="draft">{useBn ? 'খসড়া (Draft)' : 'Draft'}</option>
                      <option value="issued">{useBn ? 'ইস্যুকৃত (Issued)' : 'Issued'}</option>
                      <option value="paid">{useBn ? 'পরিশোধিত (Paid)' : 'Paid'}</option>
                      <option value="delivered">{useBn ? 'ডেলিভারড (Delivered)' : 'Delivered'}</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'তারিখ' : 'Date'}
                    </label>
                    <input
                      type="date"
                      value={doc.date}
                      onChange={(e) => onUpdateDoc({ ...doc, date: e.target.value, updatedAt: new Date().toISOString() })}
                      className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'মেয়াদ / শেষ তারিখ' : 'Due Date'}
                    </label>
                    <input
                      type="date"
                      value={doc.dueDate || ''}
                      onChange={(e) => onUpdateDoc({ ...doc, dueDate: e.target.value, updatedAt: new Date().toISOString() })}
                      className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  </div>
                </div>

                {/* Columns Manager */}
                <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                    <span>{useBn ? 'টেবিলের কলামসমূহ' : 'Table Columns'}</span>
                    <span className="text-[11px] text-slate-500 font-normal">
                      {doc.columns.length} {useBn ? 'টি কলাম' : 'columns'}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {doc.columns.map((col) => (
                      <span
                        key={col.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded text-xs font-medium"
                      >
                        <span>{col.label}</span>
                        <button
                          onClick={() => handleDeleteColumn(col.id)}
                          className="text-rose-500 hover:text-rose-700 ml-1 cursor-pointer"
                          title="মুছুন"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>

                  {/* Add Column Input */}
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      placeholder={useBn ? 'নতুন কলামের নাম...' : 'New column...'}
                      value={newColLabel}
                      onChange={(e) => setNewColLabel(e.target.value)}
                      className="flex-1 px-2.5 py-1 text-xs rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                    />
                    <select
                      value={newColType}
                      onChange={(e) => setNewColType(e.target.value as any)}
                      className="px-2 py-1 text-xs rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800"
                    >
                      <option value="text">{useBn ? 'টেক্সট' : 'Text'}</option>
                      <option value="number">{useBn ? 'সংখ্যা' : 'Number'}</option>
                    </select>
                    <button
                      onClick={handleAddColumn}
                      className="px-2.5 py-1 bg-emerald-600 text-white rounded text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Add Row Button */}
                <div className="pt-2">
                  <button
                    onClick={handleAddRow}
                    className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{useBn ? '＋ নতুন আইটেম লাইন যোগ করুন' : '+ Add Item Row'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* 2. COMPANY PROFILE */}
            {activeEditorTab === 'company' && (
              <div className="space-y-3">
                {/* Logo Upload Box */}
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {useBn ? 'কোম্পানি লোগো (লোগো ছবি আপলোড)' : 'Company Logo'}
                  </label>
                  <div className="flex items-center gap-3 mt-1.5">
                    {doc.company.logoUrl ? (
                      <div className="relative group shrink-0">
                        <img
                          src={doc.company.logoUrl}
                          alt="Company Logo"
                          className="w-12 h-12 object-contain rounded-lg border border-slate-300 bg-white p-1 shadow-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDoc({
                              ...doc,
                              company: { ...doc.company, logoUrl: '' }
                            })
                          }
                          className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white rounded-full w-4 h-4 text-[10px] flex items-center justify-center cursor-pointer shadow-xs"
                          title="লোগো মুছুন"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-400 text-xs shrink-0 bg-slate-50 dark:bg-slate-800">
                        লোগো
                      </div>
                    )}
                    <label className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer hover:bg-slate-50 transition shadow-xs">
                      <UploadCloud className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{useBn ? 'ছবি বাছুন' : 'Upload Logo'}</span>
                      <input type="file" hidden accept="image/*" onChange={handleLogoUpload} />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {useBn ? 'প্রতিষ্ঠানের নাম' : 'Business Name'}
                  </label>
                  <input
                    type="text"
                    value={doc.company.name}
                    onChange={(e) =>
                      onUpdateDoc({
                        ...doc,
                        company: { ...doc.company, name: e.target.value }
                      })
                    }
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {useBn ? 'স্লোগান / ট্যাগলাইন' : 'Tagline / Slogan'}
                  </label>
                  <input
                    type="text"
                    value={doc.company.tagline}
                    onChange={(e) =>
                      onUpdateDoc({
                        ...doc,
                        company: { ...doc.company, tagline: e.target.value }
                      })
                    }
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {useBn ? 'ঠিকানা' : 'Address'}
                  </label>
                  <input
                    type="text"
                    value={doc.company.address}
                    onChange={(e) =>
                      onUpdateDoc({
                        ...doc,
                        company: { ...doc.company, address: e.target.value }
                      })
                    }
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'ফোন নম্বর' : 'Phone'}
                    </label>
                    <input
                      type="text"
                      value={doc.company.phone}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          company: { ...doc.company, phone: e.target.value }
                        })
                      }
                      className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'ইমেইল' : 'Email'}
                    </label>
                    <input
                      type="email"
                      value={doc.company.email}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          company: { ...doc.company, email: e.target.value }
                        })
                      }
                      className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'ট্রেড লাইসেন্স' : 'Trade License'}
                    </label>
                    <input
                      type="text"
                      value={doc.company.tradeLicense}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          company: { ...doc.company, tradeLicense: e.target.value }
                        })
                      }
                      className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'ভ্যাট / BIN নম্বর' : 'VAT / BIN'}
                    </label>
                    <input
                      type="text"
                      value={doc.company.binVat}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          company: { ...doc.company, binVat: e.target.value }
                        })
                      }
                      className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 3. CLIENT / RECIPIENT */}
            {activeEditorTab === 'client' && (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {useBn ? 'গ্রাহকের নাম / স্বত্বাধিকারী' : 'Client Name'}
                  </label>
                  <input
                    type="text"
                    value={doc.client.name}
                    onChange={(e) =>
                      onUpdateDoc({
                        ...doc,
                        client: { ...doc.client, name: e.target.value }
                      })
                    }
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm font-semibold"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {useBn ? 'প্রতিষ্ঠানের নাম' : 'Client Business'}
                  </label>
                  <input
                    type="text"
                    value={doc.client.company}
                    onChange={(e) =>
                      onUpdateDoc({
                        ...doc,
                        client: { ...doc.client, company: e.target.value }
                      })
                    }
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {useBn ? 'গ্রাহকের ঠিকানা' : 'Address'}
                  </label>
                  <input
                    type="text"
                    value={doc.client.address}
                    onChange={(e) =>
                      onUpdateDoc({
                        ...doc,
                        client: { ...doc.client, address: e.target.value }
                      })
                    }
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'ফোন নম্বর' : 'Phone'}
                    </label>
                    <input
                      type="text"
                      value={doc.client.phone}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          client: { ...doc.client, phone: e.target.value }
                        })
                      }
                      className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'ইমেইল' : 'Email'}
                    </label>
                    <input
                      type="text"
                      value={doc.client.email}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          client: { ...doc.client, email: e.target.value }
                        })
                      }
                      className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {useBn ? 'গ্রাহকের নোট / বিবরণ' : 'Client Notes'}
                  </label>
                  <textarea
                    rows={2}
                    value={doc.client.notes}
                    onChange={(e) =>
                      onUpdateDoc({
                        ...doc,
                        client: { ...doc.client, notes: e.target.value }
                      })
                    }
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                  />
                </div>
              </div>
            )}

            {/* 4. TOTALS & CALCULATIONS */}
            {activeEditorTab === 'calc' && (
              <div className="space-y-3">
                <label className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={doc.calculations.autoSumTotal}
                    onChange={(e) =>
                      onUpdateDoc({
                        ...doc,
                        calculations: { ...doc.calculations, autoSumTotal: e.target.checked }
                      })
                    }
                    className="rounded text-emerald-600"
                  />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {useBn ? 'ডকুমেন্টে মোট হিসাব ও কথায় টাকা দেখান' : 'Show Totals & Amount in Words'}
                  </span>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'ভ্যাট / ট্যাক্স (%)' : 'VAT / Tax (%)'}
                    </label>
                    <input
                      type="number"
                      value={doc.calculations.taxRate}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          calculations: { ...doc.calculations, taxRate: parseNum(e.target.value) }
                        })
                      }
                      className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? `ডেলিভারি / পরিবহন চার্জ (${currencySymbol})` : `Delivery Fee (${currencySymbol})`}
                    </label>
                    <input
                      type="number"
                      value={doc.calculations.shippingFee}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          calculations: { ...doc.calculations, shippingFee: parseNum(e.target.value) }
                        })
                      }
                      className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'ডিসকাউন্ট ধরন' : 'Discount Type'}
                    </label>
                    <select
                      value={doc.calculations.discountType}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          calculations: { ...doc.calculations, discountType: e.target.value as any }
                        })
                      }
                      className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    >
                      <option value="flat">{useBn ? `নির্দিষ্ট টাকা (Flat ${currencySymbol})` : `Flat Amount (${currencySymbol})`}</option>
                      <option value="percentage">{useBn ? 'শতাংশ (%)' : 'Percentage (%)'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'ডিসকাউন্টের পরিমাণ' : 'Discount Value'}
                    </label>
                    <input
                      type="number"
                      value={doc.calculations.discountValue}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          calculations: { ...doc.calculations, discountValue: parseNum(e.target.value) }
                        })
                      }
                      className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {useBn ? `পরিশোধিত টাকা (অগ্রিম/নগদ ${currencySymbol})` : `Paid Amount (${currencySymbol})`}
                  </label>
                  <input
                    type="number"
                    value={doc.calculations.paidAmount}
                    onChange={(e) =>
                      onUpdateDoc({
                        ...doc,
                        calculations: { ...doc.calculations, paidAmount: parseNum(e.target.value) }
                      })
                    }
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs font-bold text-emerald-600 dark:text-emerald-400"
                  />
                </div>
              </div>
            )}

            {/* 5. STYLE & PAPER FORMAT */}
            {activeEditorTab === 'style' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {useBn ? 'পৃষ্ঠা ফরম্যাট (Paper Size)' : 'Paper Format'}
                  </label>
                  <select
                    value={doc.style.paperSize}
                    onChange={(e) =>
                      onUpdateDoc({
                        ...doc,
                        style: { ...doc.style, paperSize: e.target.value as any }
                      })
                    }
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs font-semibold"
                  >
                    <option value="a4">A4 (স্ট্যান্ডার্ড অফিস সাইজ - 210 × 297 mm)</option>
                    <option value="letter">Letter (লেটার সাইজ - 8.5 × 11 in)</option>
                    <option value="pos_80mm">80mm POS Slip (ছোট থার্মাল রসিদ)</option>
                    <option value="memo_half">Half-Page Memo (অর্ধেক পাতা মেমো)</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {useBn ? 'রঙের থিম (Color Palette)' : 'Theme Color Palette'}
                    </label>
                    <span className="text-[10px] text-emerald-600 font-semibold truncate max-w-[160px]">
                      {currentTheme.nameBn}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-2">
                    {Object.values(DOCUMENT_THEMES).map((th) => {
                      const isActive = doc.style.themeColor === th.id;
                      return (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => {
                            onUpdateDoc({
                              ...doc,
                              style: { ...doc.style, themeColor: th.id }
                            });
                            onToast(useBn ? `"${th.nameBn}" থিম প্রয়োগ করা হয়েছে ✓` : `"${th.nameEn}" theme applied ✓`);
                          }}
                          className={`p-2 rounded-lg flex flex-col items-center justify-between text-center cursor-pointer transition border ${
                            isActive
                              ? 'border-emerald-600 dark:border-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 shadow-xs ring-1 ring-emerald-500'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                          }`}
                        >
                          <div className="flex items-center gap-1 mb-1.5">
                            <div
                              className="w-4 h-4 rounded-full shadow-inner border border-white/50"
                              style={{ backgroundColor: th.primaryHex }}
                            />
                            <div
                              className="w-2.5 h-2.5 rounded-full shadow-inner border border-white/50 -ml-1"
                              style={{ backgroundColor: th.accentHex }}
                            />
                          </div>
                          <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate w-full">
                            {th.nameEn}
                          </span>
                          <span className="text-[9px] text-slate-400 truncate w-full">
                            {th.category}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Stamp & Watermark Toggles */}
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={doc.style.showBorder}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          style: { ...doc.style, showBorder: e.target.checked }
                        })
                      }
                      className="rounded text-emerald-600"
                    />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {useBn ? 'পৃষ্ঠায় রঙিন বর্ডার ফ্রেম দেখান' : 'Show Themed Document Border'}
                    </span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={doc.style.showStamp}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          style: { ...doc.style, showStamp: e.target.checked }
                        })
                      }
                      className="rounded text-emerald-600"
                    />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {useBn ? 'অফিসিয়াল সিলমোহর দেখান' : 'Show Official Stamp / Seal'}
                    </span>
                  </label>

                  {doc.style.showStamp && (
                    <input
                      type="text"
                      value={doc.style.stampTitle}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          style: { ...doc.style, stampTitle: e.target.value }
                        })
                      }
                      placeholder={useBn ? 'সিলের লেখা (যেমন: VERIFIED)' : 'Stamp text...'}
                      className="w-full px-3 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  )}

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={doc.style.showWatermark}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          style: { ...doc.style, showWatermark: e.target.checked }
                        })
                      }
                      className="rounded text-emerald-600"
                    />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {useBn ? 'পৃষ্ঠায় জলছাপ (Watermark) দেখান' : 'Show Watermark'}
                    </span>
                  </label>

                  {doc.style.showWatermark && (
                    <input
                      type="text"
                      value={doc.style.watermarkText}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          style: { ...doc.style, watermarkText: e.target.value }
                        })
                      }
                      placeholder={useBn ? 'জলছাপের লেখা...' : 'Watermark text...'}
                      className="w-full px-3 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  )}

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={doc.style.showQrCode}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          style: { ...doc.style, showQrCode: e.target.checked }
                        })
                      }
                      className="rounded text-emerald-600"
                    />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {useBn ? 'যাচাইকরণ QR কোড দেখান' : 'Show Verification QR'}
                    </span>
                  </label>

                  {doc.style.showQrCode && (
                    <input
                      type="text"
                      value={doc.style.qrContent}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          style: { ...doc.style, qrContent: e.target.value }
                        })
                      }
                      placeholder={useBn ? 'QR কোড ক্যাপশন / ভেরিফিকেশন কোড...' : 'QR verification label...'}
                      className="w-full px-3 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  )}
                </div>
              </div>
            )}

            {/* 6. TERMS & BANK INFO */}
            {activeEditorTab === 'terms' && (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {useBn ? 'শর্তাবলী (Terms & Conditions)' : 'Terms & Conditions'}
                  </label>
                  <textarea
                    rows={3}
                    value={doc.terms}
                    onChange={(e) => onUpdateDoc({ ...doc, terms: e.target.value })}
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {useBn ? 'অতিরিক্ত নোট / ফুটনোট (Notes)' : 'Document Footer Notes'}
                  </label>
                  <textarea
                    rows={2}
                    value={doc.notes}
                    onChange={(e) => onUpdateDoc({ ...doc, notes: e.target.value })}
                    placeholder={useBn ? 'যেমন: আমাদের সাথে থাকার জন্য ধন্যবাদ!' : 'Thank you note...'}
                    className="w-full mt-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'বিকাশ নম্বর' : 'bKash No'}
                    </label>
                    <input
                      type="text"
                      value={doc.paymentInfo.bkash}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          paymentInfo: { ...doc.paymentInfo, bkash: e.target.value }
                        })
                      }
                      className="w-full mt-1 px-3 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'নগদ নম্বর' : 'Nagad No'}
                    </label>
                    <input
                      type="text"
                      value={doc.paymentInfo.nagad}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          paymentInfo: { ...doc.paymentInfo, nagad: e.target.value }
                        })
                      }
                      className="w-full mt-1 px-3 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {useBn ? 'ব্যাংকের নাম ও শাখা' : 'Bank Name'}
                  </label>
                  <input
                    type="text"
                    value={doc.paymentInfo.bankName}
                    placeholder={useBn ? 'যেমন: ডাচ-বাংলা ব্যাংক, মতিঝিল শাখা' : 'Bank name...'}
                    onChange={(e) =>
                      onUpdateDoc({
                        ...doc,
                        paymentInfo: { ...doc.paymentInfo, bankName: e.target.value }
                      })
                    }
                    className="w-full mt-1 px-3 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'অ্যাকাউন্ট নাম' : 'A/C Name'}
                    </label>
                    <input
                      type="text"
                      value={doc.paymentInfo.accountName}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          paymentInfo: { ...doc.paymentInfo, accountName: e.target.value }
                        })
                      }
                      className="w-full mt-1 px-3 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      {useBn ? 'অ্যাকাউন্ট নম্বর' : 'A/C Number'}
                    </label>
                    <input
                      type="text"
                      value={doc.paymentInfo.accountNo}
                      onChange={(e) =>
                        onUpdateDoc({
                          ...doc,
                          paymentInfo: { ...doc.paymentInfo, accountNo: e.target.value }
                        })
                      }
                      className="w-full mt-1 px-3 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                    />
                  </div>
                </div>

                {/* Signatures Manager */}
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      {useBn ? 'স্বাক্ষর ব্লক (Signatures)' : 'Signature Blocks'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDoc({
                          ...doc,
                          signatures: [
                            ...doc.signatures,
                            {
                              id: 'sig-' + Date.now(),
                              title: useBn ? 'অনুমোদিত স্বাক্ষর' : 'Authorized Signature',
                              name: ''
                            }
                          ]
                        })
                      }
                      className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      + {useBn ? 'স্বাক্ষর যোগ' : 'Add'}
                    </button>
                  </div>
                  {doc.signatures.map((sig, idx) => (
                    <div key={sig.id} className="grid grid-cols-11 gap-1.5 items-center">
                      <input
                        type="text"
                        value={sig.title}
                        placeholder={useBn ? 'পদবি/শিরোনাম' : 'Title'}
                        onChange={(e) =>
                          onUpdateDoc({
                            ...doc,
                            signatures: doc.signatures.map((s, i) =>
                              i === idx ? { ...s, title: e.target.value } : s
                            )
                          })
                        }
                        className="col-span-5 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                      />
                      <input
                        type="text"
                        value={sig.name}
                        placeholder={useBn ? 'নাম (ঐচ্ছিক)' : 'Name'}
                        onChange={(e) =>
                          onUpdateDoc({
                            ...doc,
                            signatures: doc.signatures.map((s, i) =>
                              i === idx ? { ...s, name: e.target.value } : s
                            )
                          })
                        }
                        className="col-span-5 px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDoc({
                            ...doc,
                            signatures: doc.signatures.filter((_, i) => i !== idx)
                          })
                        }
                        className="col-span-1 text-rose-500 hover:text-rose-700 text-xs font-bold cursor-pointer text-center"
                        title={useBn ? 'মুছুন' : 'Remove'}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Right Side: LIVE RENDERED DOCUMENT SHEET */}
      <div className={`${fullPreview ? 'lg:col-span-12' : 'lg:col-span-7'} flex justify-center transition-all duration-300`}>
          <div
            id="print-document-sheet"
            className={`w-full bg-white text-slate-900 shadow-xl relative overflow-hidden transition-all duration-300 ${
              doc.style.showBorder ? `border-2 ${themeClasses.border}` : 'border border-slate-200'
            } ${
              doc.style.paperSize === 'pos_80mm'
                ? 'max-w-[380px] p-4 text-xs'
                : doc.style.paperSize === 'memo_half'
                ? 'max-w-[580px] p-6 text-xs'
                : 'max-w-[780px] p-8 text-sm'
            }`}
            style={{ minHeight: doc.style.paperSize === 'pos_80mm' ? 'auto' : '880px' }}
          >
            {/* Watermark overlay */}
            {doc.style.showWatermark && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.06] select-none z-0 rotate-[-30deg]">
                <span className="text-6xl md:text-8xl font-black text-slate-900 uppercase">
                  {doc.style.watermarkText || doc.company.name}
                </span>
              </div>
            )}

            <div className="relative z-10 space-y-4">
              {/* Document Header Band */}
              <div className={`border-b-2 ${themeClasses.border} pb-4 flex flex-wrap justify-between items-start gap-3`}>
                <div className="max-w-[65%] flex items-start gap-3">
                  {doc.company.logoUrl && (
                    <img
                      src={doc.company.logoUrl}
                      alt="Company Logo"
                      className="w-14 h-14 object-contain rounded-lg border border-slate-200 bg-white p-1 shrink-0 shadow-xs"
                    />
                  )}
                  <div>
                    <h1 className="text-xl md:text-2xl font-black tracking-tight text-slate-950 leading-tight">
                      {doc.company.name || 'প্রতিষ্ঠানের নাম'}
                    </h1>
                    {doc.company.tagline && (
                      <div className="text-xs text-slate-600 font-medium mt-0.5">
                        {doc.company.tagline}
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500 mt-1 space-y-0.5 leading-tight">
                      {doc.company.address && <div>{doc.company.address}</div>}
                      <div className="flex flex-wrap gap-2">
                        {doc.company.phone && <span>ফোন: {d(doc.company.phone)}</span>}
                        {doc.company.email && <span>ইমেইল: {doc.company.email}</span>}
                      </div>
                      {(doc.company.tradeLicense || doc.company.binVat) && (
                        <div className="text-[10px] text-slate-400">
                          {doc.company.tradeLicense && `ট্রেড লাইসেন্স: ${doc.company.tradeLicense} `}
                          {doc.company.binVat && `| ${doc.company.binVat}`}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div
                    className={`inline-block px-3 py-1 rounded text-xs font-bold uppercase tracking-wider ${themeClasses.headerBg}`}
                  >
                    {doc.title || 'চালান ও ইনভয়েস'}
                  </div>
                  {/* Status Indicator */}
                  <div className="mt-1">
                    <span
                      className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        doc.status === 'paid'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : doc.status === 'delivered'
                          ? 'bg-blue-50 text-blue-700 border-blue-300'
                          : doc.status === 'issued'
                          ? 'bg-amber-50 text-amber-700 border-amber-300'
                          : 'bg-slate-100 text-slate-700 border-slate-300'
                      }`}
                    >
                      {doc.status === 'paid'
                        ? 'পরিশোধিত / PAID'
                        : doc.status === 'delivered'
                        ? 'ডেলিভারড'
                        : doc.status === 'issued'
                        ? 'ইস্যুকৃত'
                        : 'খসড়া'}
                    </span>
                  </div>
                  <div className="mt-2 text-xs space-y-0.5 font-medium">
                    <div>
                      <span className="text-slate-500">নং:</span>{' '}
                      <b className="tabular-nums font-bold text-slate-900">{d(doc.docNumber)}</b>
                    </div>
                    <div>
                      <span className="text-slate-500">তারিখ:</span>{' '}
                      <span className="tabular-nums">{d(doc.date)}</span>
                    </div>
                    {doc.dueDate && (
                      <div>
                        <span className="text-slate-500">মেয়াদ:</span>{' '}
                        <span className="tabular-nums">{d(doc.dueDate)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Client & Bill-to section */}
              {(doc.client.name || doc.client.company || doc.client.phone || doc.client.address || doc.client.notes) && (
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    {useBn ? 'প্রাপক / বিল প্রাপকের বিবরণ:' : 'Bill To:'}
                  </div>
                  {doc.client.name && <div className="font-bold text-sm text-slate-900">{doc.client.name}</div>}
                  {doc.client.company && <div className="text-slate-700 font-medium">{doc.client.company}</div>}
                  {doc.client.address && <div className="text-slate-600">{doc.client.address}</div>}
                  <div className="flex flex-wrap gap-3 text-slate-600">
                    {doc.client.phone && <span>মোবাইল: {d(doc.client.phone)}</span>}
                    {doc.client.email && <span>ইমেইল: {doc.client.email}</span>}
                  </div>
                  {doc.client.notes && (
                    <div className="text-[11px] text-slate-500 mt-1 italic">{doc.client.notes}</div>
                  )}
                </div>
              )}

              {/* Dynamic Interactive Document Table */}
              <div className="overflow-x-auto border border-slate-300 rounded-md">
                <table className="w-full text-xs text-left">
                  <thead className={themeClasses.headerBg}>
                    <tr>
                      <th className="p-2 text-center w-8">#</th>
                      {doc.columns.map((col) => (
                        <th
                          key={col.id}
                          style={{ width: col.width }}
                          className={`p-2 font-bold ${
                            col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                          }`}
                        >
                          {col.label}
                        </th>
                      ))}
                      <th className="p-2 text-center w-8 print:hidden"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {doc.rows.map((row, rIdx) => (
                      <tr key={row.id} className="hover:bg-slate-50/80">
                        <td className="p-2 text-center text-slate-400 tabular-nums">{d(rIdx + 1)}</td>
                        {doc.columns.map((col) => (
                          <td
                            key={col.id}
                            className={`p-1.5 ${
                              col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                            }`}
                          >
                            <input
                              type="text"
                              value={row[col.id] ?? ''}
                              onChange={(e) => handleCellChange(row.id, col.id, e.target.value)}
                              className={`w-full bg-transparent text-slate-900 px-1 py-0.5 rounded border-b border-transparent hover:border-slate-300 focus:border-emerald-500 focus:bg-emerald-50/30 text-xs ${
                                col.align === 'right' ? 'text-right font-medium tabular-nums' : col.align === 'center' ? 'text-center' : ''
                              }`}
                            />
                          </td>
                        ))}
                        <td className="p-1 text-center print:hidden">
                          <div className="inline-flex items-center gap-0.5">
                            <button
                              type="button"
                              disabled={rIdx === 0}
                              onClick={() => handleMoveRow(rIdx, 'up')}
                              className="text-slate-400 hover:text-slate-700 disabled:opacity-20 p-0.5 cursor-pointer text-xs"
                              title={useBn ? 'উপরে নিন' : 'Move Up'}
                            >
                              ▲
                            </button>
                            <button
                              type="button"
                              disabled={rIdx === doc.rows.length - 1}
                              onClick={() => handleMoveRow(rIdx, 'down')}
                              className="text-slate-400 hover:text-slate-700 disabled:opacity-20 p-0.5 cursor-pointer text-xs"
                              title={useBn ? 'নিচে নিন' : 'Move Down'}
                            >
                              ▼
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRow(row.id)}
                              className="text-slate-300 hover:text-rose-500 text-xs p-0.5 cursor-pointer"
                              title={useBn ? 'মুছুন' : 'Delete'}
                            >
                              ✕
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Calculations, Stamp & Payment Summary Split */}
              <div className={`grid grid-cols-1 ${doc.calculations.autoSumTotal ? 'md:grid-cols-2' : ''} gap-4 pt-2`}>
                {/* Left: Payment Info & Notes & Stamp */}
                <div className="space-y-3">
                  {(doc.paymentInfo.bkash || doc.paymentInfo.nagad || doc.paymentInfo.bankName || doc.paymentInfo.accountNo) && (
                    <div className="bg-slate-50 p-2.5 rounded border border-slate-200 text-[11px] space-y-1 text-slate-700">
                      <div className="font-bold text-slate-800">{useBn ? 'পেমেন্ট মাধ্যম:' : 'Payment Info:'}</div>
                      {doc.paymentInfo.bkash && <div>বিকাশ: {d(doc.paymentInfo.bkash)}</div>}
                      {doc.paymentInfo.nagad && <div>নগদ: {d(doc.paymentInfo.nagad)}</div>}
                      {doc.paymentInfo.bankName && <div>ব্যাংক: {doc.paymentInfo.bankName}</div>}
                      {(doc.paymentInfo.accountName || doc.paymentInfo.accountNo) && (
                        <div>
                          {doc.paymentInfo.accountName && <span>{doc.paymentInfo.accountName} </span>}
                          {doc.paymentInfo.accountNo && <span className="tabular-nums">({d(doc.paymentInfo.accountNo)})</span>}
                        </div>
                      )}
                    </div>
                  )}

                  {doc.terms && (
                    <div className="text-[10px] text-slate-500 whitespace-pre-line leading-relaxed">
                      <b className="text-slate-700">{useBn ? 'শর্তাবলী:' : 'Terms:'}</b>
                      {'\n' + doc.terms}
                    </div>
                  )}

                  {doc.notes && (
                    <div className="text-[11px] text-slate-600 italic bg-slate-50/80 px-2.5 py-1.5 rounded border border-slate-200">
                      {doc.notes}
                    </div>
                  )}

                  {/* Stamp Display */}
                  {doc.style.showStamp && (
                    <div className="pt-2">
                      <div
                        className={`inline-flex flex-col items-center justify-center w-28 h-28 rounded-full border-2 border-dashed font-black text-center p-2 rotate-[-8deg] ${themeClasses.stamp}`}
                      >
                        <ShieldCheck className="w-6 h-6 mb-0.5" />
                        <span className="text-[9px] uppercase tracking-wider">{doc.company.name?.slice(0, 16)}</span>
                        <span className="text-[10px] font-bold mt-0.5">{doc.style.stampTitle || 'VERIFIED'}</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right: Subtotal, VAT, Discount & Grand Total Card */}
                {doc.calculations.autoSumTotal && (
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between py-1 border-b border-slate-200">
                      <span className="text-slate-600">{useBn ? 'মোট মূল্য (Subtotal):' : 'Subtotal:'}</span>
                      <span className="font-semibold tabular-nums">{currencySymbol} {f(subTotal)}</span>
                    </div>

                    {discountAmount > 0 && (
                      <div className="flex justify-between py-1 border-b border-slate-200 text-rose-600">
                        <span>{useBn ? 'ডিসকাউন্ট (ছাড়):' : 'Discount:'}</span>
                        <span className="font-semibold tabular-nums">- {currencySymbol} {f(discountAmount)}</span>
                      </div>
                    )}

                    {taxAmount > 0 && (
                      <div className="flex justify-between py-1 border-b border-slate-200">
                        <span>{useBn ? `ভ্যাট / ট্যাক্স (${d(doc.calculations.taxRate)}%):` : `Tax (${doc.calculations.taxRate}%):`}</span>
                        <span className="font-semibold tabular-nums">+ {currencySymbol} {f(taxAmount)}</span>
                      </div>
                    )}

                    {doc.calculations.shippingFee > 0 && (
                      <div className="flex justify-between py-1 border-b border-slate-200">
                        <span>{useBn ? 'ডেলিভারি চার্জ:' : 'Delivery Fee:'}</span>
                        <span className="font-semibold tabular-nums">+ {currencySymbol} {f(doc.calculations.shippingFee)}</span>
                      </div>
                    )}

                    <div className={`flex justify-between p-2 rounded font-black text-sm ${themeClasses.lightBg} border ${themeClasses.border}`}>
                      <span>{useBn ? 'সর্বমোট প্রদেয়:' : 'Grand Total:'}</span>
                      <span className="tabular-nums">{currencySymbol} {f(grandTotal)}</span>
                    </div>

                    {doc.calculations.paidAmount > 0 && (
                      <>
                        <div className="flex justify-between py-1 text-emerald-700">
                          <span>{useBn ? 'পরিশোধিত টাকা:' : 'Paid:'}</span>
                          <span className="font-bold tabular-nums">{currencySymbol} {f(doc.calculations.paidAmount)}</span>
                        </div>
                        <div className="flex justify-between py-1 font-bold text-rose-700 border-t border-slate-300">
                          <span>{useBn ? 'অবশিষ্ট বকেয়া:' : 'Due Balance:'}</span>
                          <span className="tabular-nums">{currencySymbol} {f(dueAmount)}</span>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Bengali In-words Amount Banner */}
              {doc.calculations.autoSumTotal && (
                <div className="p-2.5 rounded bg-slate-50 border border-slate-200 text-xs text-slate-800">
                  <span className="font-bold text-slate-700">{useBn ? 'কথায়:' : 'In Words:'} </span>
                  <span className="font-semibold italic text-slate-900">{numberToWordsBn(grandTotal)}</span>
                </div>
              )}

              {/* Signatures & Seal Footer */}
              <div className="pt-10 flex flex-wrap justify-between items-end gap-4 text-xs">
                {doc.signatures.map((sig) => (
                  <div key={sig.id} className="text-center min-w-[140px]">
                    <div className="border-t border-slate-400 pt-1 font-bold text-slate-800">
                      {sig.title}
                    </div>
                    {sig.name && <div className="text-[10px] text-slate-500">{sig.name}</div>}
                  </div>
                ))}

                {doc.style.showQrCode && (
                  <div className="text-right ml-auto">
                    <div className="inline-block p-1 bg-slate-100 rounded border border-slate-200">
                      <QrCode className="w-12 h-12 text-slate-800" />
                    </div>
                    <div className="text-[9px] text-slate-500 mt-0.5 max-w-[140px] truncate">
                      {doc.style.qrContent || 'ডিজিটাল ভেরিফিকেশন'}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stock Product Picker Modal */}
      {showAddFromStock && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 print:hidden">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4 max-h-[85vh] flex flex-col animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  {useBn ? 'স্টক খাতা থেকে পণ্য নির্বাচন' : 'Pick from Stock Khata'}
                </h3>
              </div>
              <button
                onClick={() => setShowAddFromStock(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <input
              type="text"
              placeholder={useBn ? '🔍 পণ্য খুঁজুন...' : 'Search items...'}
              value={stockSearchQuery}
              onChange={(e) => setStockSearchQuery(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-xs focus:ring-2 focus:ring-emerald-500"
            />

            <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-72">
              {stockProducts
                .filter((p) =>
                  !stockSearchQuery.trim() ||
                  p.name.toLowerCase().includes(stockSearchQuery.toLowerCase())
                )
                .map((p, idx) => {
                  const currentStock =
                    p.opening +
                    p.entries.reduce((s, e) => s + Number(e.inQty || 0), 0) -
                    p.entries.reduce((s, e) => s + Number(e.outQty || 0), 0);
                  return (
                    <div
                      key={idx}
                      onClick={() => handleAddStockProduct(p)}
                      className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-slate-700/60 cursor-pointer transition flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">{p.name}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {useBn ? 'বর্তমান স্টক:' : 'Stock:'} {d(currentStock)} | {useBn ? 'দর:' : 'Rate:'} {currencySymbol}{f(p.rate)}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="px-3 py-1.5 rounded bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 cursor-pointer"
                      >
                        + {useBn ? 'যোগ করুন' : 'Add'}
                      </button>
                    </div>
                  );
                })}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setShowAddFromStock(false)}
                className="px-4 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
              >
                {useBn ? 'বন্ধ করুন' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
