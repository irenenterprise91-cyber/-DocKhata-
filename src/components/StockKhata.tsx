import React, { useState, useMemo } from 'react';
import {
  Search,
  Printer,
  FileDown,
  Copy,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  FileText
} from 'lucide-react';
import { Product, StockStore } from '../types';
import {
  MONTH_NAMES_BN,
  MONTH_NAMES_EN,
  toBnDigits,
  formatNum,
  parseNum
} from '../utils/constants';

interface StockKhataProps {
  tab: 'dashboard' | 'summary' | 'annual' | 'order' | 'ledger';
  store: StockStore;
  onUpdateStore: (updater: (prev: StockStore) => StockStore) => void;
  useBn: boolean;
  currencySymbol?: string;
  currentProductIndex?: number;
  onSelectProductIndex?: (index: number) => void;
  onSwitchTab?: (tab: string, productIndex?: number) => void;
  onSendOrderToDesigner?: (customerName: string, items: Array<{ name: string; qty: number; rate: number; total: number }>) => void;
  onToast: (msg: string) => void;
}

export const StockKhata: React.FC<StockKhataProps> = ({
  tab,
  store,
  onUpdateStore,
  useBn,
  currencySymbol = '৳',
  currentProductIndex: externalProductIndex,
  onSelectProductIndex,
  onSwitchTab,
  onSendOrderToDesigner,
  onToast
}) => {
  const [selectedYear, setSelectedYear] = useState<number>(0);
  const [selectedMonth, setSelectedMonth] = useState<number>(0);
  const [internalProductIndex, setInternalProductIndex] = useState<number>(0);
  const rawProductIndex = externalProductIndex !== undefined ? externalProductIndex : internalProductIndex;
  const currentProductIndex =
    store.products.length > 0 && rawProductIndex >= 0 && rawProductIndex < store.products.length
      ? rawProductIndex
      : 0;
  const setCurrentProductIndex = (idx: number | ((prev: number) => number)) => {
    const nextIdx = typeof idx === 'function' ? idx(currentProductIndex) : idx;
    setInternalProductIndex(nextIdx);
    onSelectProductIndex?.(nextIdx);
  };
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showAddProductModal, setShowAddProductModal] = useState<boolean>(false);
  const [newProductName, setNewProductName] = useState<string>('');
  const [newProductRate, setNewProductRate] = useState<number>(0);
  const [newProductOpening, setNewProductOpening] = useState<number>(0);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const activeYear = selectedYear || currentYear;
  const activeMonth = selectedMonth ? selectedMonth - 1 : currentMonth;

  const monthNames = useBn ? MONTH_NAMES_BN : MONTH_NAMES_EN;
  const f = (val: number) => formatNum(val, useBn);
  const d = (val: string | number) => (useBn ? toBnDigits(val) : String(val));

  // Compute running balance for a product
  const getProductCalculation = (product: Product) => {
    let running = product.opening;
    let lastDate = '';
    return product.entries.map((entry) => {
      if (entry.date) lastDate = entry.date;
      const inVal = parseNum(entry.inQty);
      const outVal = parseNum(entry.outQty);
      const pre = running;
      running = pre + inVal - outVal;
      return {
        date: lastDate,
        inQty: inVal,
        outQty: outVal,
        pre,
        rem: running,
        remarks: entry.remarks
      };
    });
  };

  // Product total totals
  const getProductTotals = (product: Product) => {
    let totalIn = 0;
    let totalOut = 0;
    product.entries.forEach((e) => {
      totalIn += parseNum(e.inQty);
      totalOut += parseNum(e.outQty);
    });
    return {
      totalIn,
      totalOut,
      current: product.opening + totalIn - totalOut
    };
  };

  // Product month statistics
  const getProductMonthStats = (product: Product, y: number, m: number) => {
    const monthKey = `${y}-${String(m + 1).padStart(2, '0')}`;
    let balance = product.opening;
    let inQty = 0;
    let outQty = 0;

    const calc = getProductCalculation(product);
    calc.forEach((row) => {
      if (!row.date) return;
      const ym = row.date.slice(0, 7);
      if (ym < monthKey) {
        balance += row.inQty - row.outQty;
      } else if (ym === monthKey) {
        inQty += row.inQty;
        outQty += row.outQty;
      }
    });

    const closing = balance + inQty - outQty;
    const salesVal = outQty * product.rate;
    return {
      opening: balance,
      inQty,
      outQty,
      closing,
      salesVal
    };
  };

  const getStockStatus = (closing: number, minStock: number): [string, 'bad' | 'low' | 'ok'] => {
    if (closing < 0) return [useBn ? 'ভুল এন্ট্রি!' : 'Negative!', 'bad'];
    if (closing <= minStock) return [useBn ? '⚠ কম স্টক' : '⚠ Low Stock', 'low'];
    return [useBn ? 'ঠিক আছে' : 'Normal', 'ok'];
  };

  // Dashboard calculations
  const dashboardStats = useMemo(() => {
    const productsStats = store.products.map((p, idx) => {
      const mStats = getProductMonthStats(p, activeYear, activeMonth);
      const yearOuts = Array.from({ length: 12 }, (_, k) => getProductMonthStats(p, activeYear, k).outQty);
      return {
        index: idx,
        product: p,
        monthStats: mStats,
        yearOuts,
        yearTotalOut: yearOuts.reduce((a, b) => a + b, 0)
      };
    });

    let totalStockVal = 0;
    let lowStockCount = 0;
    let monthSalesVal = 0;
    let monthSalesQty = 0;

    productsStats.forEach((item) => {
      totalStockVal += item.monthStats.closing * item.product.rate;
      monthSalesVal += item.monthStats.salesVal;
      monthSalesQty += item.monthStats.outQty;
      const [_, st] = getStockStatus(item.monthStats.closing, item.product.minStock);
      if (st !== 'ok') lowStockCount++;
    });

    const monthlySalesArr = Array.from({ length: 12 }, (_, k) =>
      productsStats.reduce((acc, item) => acc + item.yearOuts[k], 0)
    );

    const yearTotalSales = monthlySalesArr.reduce((a, b) => a + b, 0);

    const topSelling = [...productsStats]
      .sort((a, b) => b.yearTotalOut - a.yearTotalOut)
      .slice(0, 6);

    const lowStockItems = productsStats
      .filter((item) => getStockStatus(item.monthStats.closing, item.product.minStock)[1] !== 'ok')
      .slice(0, 8);

    return {
      productsStats,
      totalStockVal,
      lowStockCount,
      monthSalesVal,
      monthSalesQty,
      monthlySalesArr,
      yearTotalSales,
      topSelling,
      lowStockItems
    };
  }, [store.products, activeYear, activeMonth, useBn]);

  // Year/Month select controls
  const renderYearMonthBar = () => (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      <select
        value={selectedYear}
        onChange={(e) => setSelectedYear(Number(e.target.value))}
        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium focus:ring-2 focus:ring-emerald-500"
      >
        <option value={0}>{useBn ? `বছর: বর্তমান (${d(currentYear)})` : `Year: Current (${currentYear})`}</option>
        {[2024, 2025, 2026, 2027, 2028, 2029, 2030].map((y) => (
          <option key={y} value={y}>
            {d(y)}
          </option>
        ))}
      </select>

      <select
        value={selectedMonth}
        onChange={(e) => setSelectedMonth(Number(e.target.value))}
        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-medium focus:ring-2 focus:ring-emerald-500"
      >
        <option value={0}>{useBn ? `মাস: বর্তমান (${monthNames[currentMonth]})` : `Month: Current (${monthNames[currentMonth]})`}</option>
        {monthNames.map((name, i) => (
          <option key={i} value={i + 1}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );

  // SVG Chart for Monthly Sales
  const renderChart = (data: number[], labels: string[]) => {
    const maxVal = Math.max(...data, 1);
    const width = 640;
    const height = 190;
    const barWidth = 38;

    return (
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height + 28}`} className="w-full h-auto min-w-[550px]">
          <g>
            {data.map((val, idx) => {
              const barHeight = (val / maxVal) * (height - 24);
              const barX = idx * 53 + 8;
              const barY = height - barHeight;
              return (
                <g key={idx} className="group cursor-pointer">
                  <rect
                    x={barX}
                    y={barY}
                    width={barWidth}
                    height={barHeight}
                    rx={6}
                    className="fill-emerald-600 dark:fill-emerald-500 transition-all duration-300 hover:fill-emerald-500"
                  >
                    <title>{`${labels[idx]}: ${f(val)}`}</title>
                  </rect>
                  <text
                    x={barX + barWidth / 2}
                    y={barY - 6}
                    fontSize={11}
                    textAnchor="middle"
                    className="fill-slate-700 dark:fill-slate-300 font-medium"
                  >
                    {val > 0 ? f(val) : ''}
                  </text>
                  <text
                    x={barX + barWidth / 2}
                    y={height + 18}
                    fontSize={11}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 font-medium"
                  >
                    {labels[idx].slice(0, 3)}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    );
  };

  // CSV Export for Summary
  const handleExportCsv = () => {
    let csvContent = '\ufeffক্রম,পণ্যের নাম,দর (টাকা),শুরুতে স্টক,নতুন জমা,বিক্রয়,মাস শেষে স্টক,সর্বনিম্ন,স্টক মূল্য,বিক্রয় মূল্য,অবস্থা\n';
    store.products.forEach((p, idx) => {
      const stats = getProductMonthStats(p, activeYear, activeMonth);
      const [stLabel] = getStockStatus(stats.closing, p.minStock);
      csvContent += [
        idx + 1,
        `"${p.name.replace(/"/g, '""')}"`,
        p.rate,
        stats.opening,
        stats.inQty,
        stats.outQty,
        stats.closing,
        p.minStock,
        stats.closing * p.rate,
        stats.salesVal,
        `"${stLabel.replace(/"/g, '""')}"`
      ].join(',') + '\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `stock-summary-${activeYear}-${activeMonth + 1}.csv`;
    link.click();
    onToast(useBn ? 'এক্সেল/সিএসভি ফাইল ডাউনলোড হয়েছে ✓' : 'CSV exported successfully ✓');
  };

  // Copy order to clipboard
  const handleCopyOrder = () => {
    let grandTotal = 0;
    let text = `📦 ${useBn ? 'অর্ডার মেমো' : 'Order Memo'} — ${store.customer || (useBn ? 'সম্মানিত গ্রাহক' : 'Valued Customer')} (${d(now.toLocaleDateString('en-GB'))})\n`;
    text += '--------------------------------------------------\n';
    store.products.forEach((p, idx) => {
      const qty = parseNum(store.orderQuantities[idx]);
      if (qty > 0) {
        const total = qty * p.rate;
        text += `${p.name} × ${d(qty)} = ${currencySymbol} ${f(total)}\n`;
        grandTotal += total;
      }
    });
    text += '--------------------------------------------------\n';
    text += `${useBn ? 'সর্বমোট মূল্য' : 'Grand Total'}: ${currencySymbol} ${f(grandTotal)}`;

    navigator.clipboard.writeText(text).then(
      () => onToast(useBn ? 'অর্ডার মেমো কপি হয়েছে ✓' : 'Copied to clipboard ✓'),
      () => onToast('কপি করা সম্ভব হয়নি')
    );
  };

  // Clear orders
  const handleClearOrders = () => {
    if (window.confirm(useBn ? 'সকল অর্ডারের পরিমাণ মুছে ফেলতে চান?' : 'Clear all order quantities?')) {
      onUpdateStore((prev) => ({ ...prev, orderQuantities: {} }));
      onToast(useBn ? 'অর্ডার মুছে ফেলা হয়েছে' : 'Orders cleared');
    }
  };

  // 1-Click Send Order to Custom Document Designer
  const handleCreateDocumentFromOrder = () => {
    const orderItems: Array<{ name: string; qty: number; rate: number; total: number }> = [];
    store.products.forEach((p, idx) => {
      const qty = parseNum(store.orderQuantities[idx]);
      if (qty > 0) {
        orderItems.push({
          name: p.name,
          qty,
          rate: p.rate,
          total: qty * p.rate
        });
      }
    });

    if (orderItems.length === 0) {
      onToast(useBn ? 'কমপক্ষে একটি পণ্যের পরিমাণ দিন!' : 'Add at least one item quantity!');
      return;
    }

    if (onSendOrderToDesigner) {
      onSendOrderToDesigner(store.customer, orderItems);
      onToast(useBn ? 'অর্ডার থেকে চালান তৈরি করতে ডিজাইনারে নেওয়া হচ্ছে...' : 'Opening in Document Designer...');
    }
  };

  // Product ledger edit functions (strictly immutable)
  const handleLedgerCellEdit = (entryIndex: number, fieldIndex: number, val: string) => {
    onUpdateStore((prev) => ({
      ...prev,
      products: prev.products.map((prod, pIdx) => {
        if (pIdx !== currentProductIndex) return prod;
        const newEntries = prod.entries.map((entry, eIdx) => {
          if (eIdx !== entryIndex) return entry;
          const updated = { ...entry };
          if (fieldIndex === 0) updated.date = val;
          else if (fieldIndex === 1) updated.inQty = parseNum(val);
          else if (fieldIndex === 2) updated.outQty = parseNum(val);
          else if (fieldIndex === 3) updated.remarks = val;
          return updated;
        });
        return { ...prod, entries: newEntries };
      })
    }));
    onToast(useBn ? 'সংরক্ষিত হয়েছে ✓' : 'Saved ✓');
  };

  const handleAddLedgerRow = () => {
    onUpdateStore((prev) => ({
      ...prev,
      products: prev.products.map((prod, pIdx) => {
        if (pIdx !== currentProductIndex) return prod;
        return {
          ...prod,
          entries: [
            ...prod.entries,
            {
              date: new Date().toISOString().slice(0, 10),
              inQty: 0,
              outQty: 0,
              remarks: ''
            }
          ]
        };
      })
    }));
  };

  const handleDeleteLedgerRow = (entryIndex: number) => {
    if (window.confirm(useBn ? 'এই এন্ট্রি লাইনটি মুছে ফেলতে চান?' : 'Delete this row?')) {
      onUpdateStore((prev) => ({
        ...prev,
        products: prev.products.map((prod, pIdx) => {
          if (pIdx !== currentProductIndex) return prod;
          return {
            ...prod,
            entries: prod.entries.filter((_, idx) => idx !== entryIndex)
          };
        })
      }));
      onToast(useBn ? 'লাইনটি মুছে ফেলা হয়েছে' : 'Row deleted');
    }
  };

  const handleCreateNewProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProductName.trim()) return;

    const newIndex = store.products.length;
    onUpdateStore((prev) => ({
      ...prev,
      products: [
        ...prev.products,
        {
          name: newProductName.trim(),
          rate: newProductRate,
          opening: newProductOpening,
          minStock: 10,
          entries: []
        }
      ]
    }));

    setCurrentProductIndex(newIndex);
    setShowAddProductModal(false);
    setNewProductName('');
    setNewProductRate(0);
    setNewProductOpening(0);
    onToast(useBn ? 'নতুন পণ্য যুক্ত হয়েছে ✓' : 'New product added ✓');
  };

  const handleDeleteCurrentProduct = () => {
    if (store.products.length <= 1) {
      onToast(useBn ? 'সর্বশেষ পণ্যটি মোছা যাবে না' : 'Cannot delete the only product');
      return;
    }
    const currentProd = store.products[currentProductIndex];
    if (!currentProd) return;
    if (window.confirm(useBn ? `"${currentProd.name}" পণ্য ও এর সমস্ত রেকর্ড মুছে ফেলতে চান?` : `Delete product "${currentProd.name}"?`)) {
      onUpdateStore((prev) => {
        const newProducts = prev.products.filter((_, idx) => idx !== currentProductIndex);
        return { ...prev, products: newProducts };
      });
      setCurrentProductIndex(0);
      onToast(useBn ? 'পণ্য মুছে ফেলা হয়েছে' : 'Product deleted');
    }
  };

  // Status badge helper
  const renderStatusBadge = (status: [string, 'bad' | 'low' | 'ok']) => {
    const badgeColors = {
      bad: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-300 dark:border-rose-800',
      low: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800',
      ok: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
    };
    return (
      <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${badgeColors[status[1]]}`}>
        {status[0]}
      </span>
    );
  };

  // 1. DASHBOARD VIEW
  if (tab === 'dashboard') {
    return (
      <div className="space-y-6">
        {renderYearMonthBar()}

        {/* Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm border-t-4 border-t-emerald-600">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">{useBn ? 'মোট পণ্য' : 'Total Items'}</div>
            <div className="text-2xl font-bold mt-1 text-slate-900 dark:text-white tabular-nums">{d(store.products.length)}</div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm border-t-4 border-t-amber-500">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">{useBn ? 'কম স্টক / অ্যালার্ট' : 'Low Stock Items'}</div>
            <div className="text-2xl font-bold mt-1 text-amber-600 dark:text-amber-400 tabular-nums">{d(dashboardStats.lowStockCount)}</div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm border-t-4 border-t-emerald-500">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">{`${monthNames[activeMonth]} ${useBn ? 'বিক্রয় পরিমাণ' : 'Sales Qty'}`}</div>
            <div className="text-2xl font-bold mt-1 text-slate-900 dark:text-white tabular-nums">{f(dashboardStats.monthSalesQty)}</div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm border-t-4 border-t-emerald-600">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">{`${monthNames[activeMonth]} ${useBn ? 'বিক্রয় মূল্য' : 'Sales Value'}`}</div>
            <div className="text-2xl font-bold mt-1 text-emerald-700 dark:text-emerald-400 tabular-nums">৳ {f(dashboardStats.monthSalesVal)}</div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm border-t-4 border-t-blue-500">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">{useBn ? 'মজুদ স্টকের মূল্য' : 'Stock Value'}</div>
            <div className="text-2xl font-bold mt-1 text-blue-700 dark:text-blue-400 tabular-nums">৳ {f(dashboardStats.totalStockVal)}</div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm border-t-4 border-t-purple-500">
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">{useBn ? `${d(activeYear)} মোট বিক্রয়` : `${activeYear} Total Sales`}</div>
            <div className="text-2xl font-bold mt-1 text-purple-700 dark:text-purple-400 tabular-nums">{f(dashboardStats.yearTotalSales)}</div>
          </div>
        </div>

        {/* Charts & Top Items Split */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <span>{useBn ? `মাসওয়ারি বিক্রয় পরিমাণ — ${d(activeYear)}` : `Monthly Sales Volume — ${activeYear}`}</span>
              </h3>
            </div>
            {renderChart(dashboardStats.monthlySalesArr, monthNames)}
          </div>

          <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <h3 className="font-bold text-base text-slate-900 dark:text-white mb-4">
              🏆 {useBn ? 'সর্বাধিক বিক্রিত পণ্য' : 'Top Selling Products'}
            </h3>
            <div className="space-y-3">
              {dashboardStats.topSelling.map((item, rank) => {
                const topMax = dashboardStats.topSelling[0]?.yearTotalOut || 1;
                const pct = Math.min(100, Math.round((item.yearTotalOut / topMax) * 100));
                return (
                  <div
                    key={item.index}
                    onClick={() => {
                      setCurrentProductIndex(item.index);
                      onSwitchTab?.('ledger', item.index);
                    }}
                    className="space-y-1 cursor-pointer group"
                    title={useBn ? 'খাতা দেখতে ক্লিক করুন' : 'Click to view ledger'}
                  >
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="truncate max-w-[190px] text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 transition">
                        {d(rank + 1)}. {item.product.name}
                      </span>
                      <span className="tabular-nums text-emerald-700 dark:text-emerald-400">{f(item.yearTotalOut)}</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <span>⚠ {useBn ? `স্টক নজরে রাখুন (${monthNames[activeMonth]} শেষে)` : `Inventory Alerts (${monthNames[activeMonth]})`}</span>
            </h3>
            <span className="text-xs text-slate-500">
              {dashboardStats.lowStockItems.length} {useBn ? 'টি পণ্য নজরদারি তালিকায়' : 'items flagged'}
            </span>
          </div>

          {dashboardStats.lowStockItems.length === 0 ? (
            <div className="py-6 text-center text-sm font-medium text-emerald-600 dark:text-emerald-400">
              ✅ {useBn ? 'সকল পণ্যের মজুদ সন্তোষজনক অবস্থায় আছে।' : 'All inventory levels are sufficient.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {dashboardStats.lowStockItems.map((item) => {
                const status = getStockStatus(item.monthStats.closing, item.product.minStock);
                return (
                  <div
                    key={item.index}
                    onClick={() => {
                      setCurrentProductIndex(item.index);
                      onSwitchTab?.('ledger', item.index);
                    }}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-400 cursor-pointer transition bg-slate-50/50 dark:bg-slate-900/30"
                  >
                    <div className="font-semibold text-xs text-slate-900 dark:text-white truncate">
                      {item.product.name}
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-slate-500 font-medium">
                        {useBn ? 'মজুদ:' : 'Stock:'} <b className="text-slate-800 dark:text-slate-200 tabular-nums">{f(item.monthStats.closing)}</b>
                      </span>
                      {renderStatusBadge(status)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. SUMMARY VIEW
  if (tab === 'summary') {
    const filteredRows = store.products
      .map((p, idx) => {
        const stats = getProductMonthStats(p, activeYear, activeMonth);
        const totals = getProductTotals(p);
        const status = getStockStatus(stats.closing, p.minStock);

        return {
          index: idx,
          product: p,
          stats,
          totals,
          status
        };
      })
      .filter((row) => {
        if (searchQuery.trim() && !row.product.name.toLowerCase().includes(searchQuery.toLowerCase())) {
          return false;
        }
        if (statusFilter && row.status[1] !== statusFilter) {
          return false;
        }
        return true;
      });

    let grandClosingVal = 0;
    let grandSalesVal = 0;
    let totalFlagged = 0;
    filteredRows.forEach((row) => {
      if (row.status[1] !== 'ok') totalFlagged++;
      grandClosingVal += row.stats.closing * row.product.rate;
      grandSalesVal += row.stats.salesVal;
    });

    return (
      <div className="space-y-4">
        {/* Controls Bar */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            {renderYearMonthBar()}

            <div className="relative min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder={useBn ? '🔍 পণ্য খুঁজুন...' : 'Search items...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">{useBn ? 'সব অবস্থা' : 'All Status'}</option>
              <option value="low">{useBn ? '⚠ কম স্টক' : 'Low Stock'}</option>
              <option value="bad">{useBn ? 'ভুল এন্ট্রি' : 'Negative'}</option>
              <option value="ok">{useBn ? 'ঠিক আছে' : 'Normal'}</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>Excel/CSV</span>
            </button>
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{useBn ? 'প্রিন্ট' : 'Print'}</span>
            </button>
          </div>
        </div>

        {/* Title */}
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {monthNames[activeMonth]} {d(activeYear)} — {useBn ? 'স্টক সারাংশ ও মূল্যায়ন' : 'Stock Summary'}
          </h2>
          <span className="text-xs text-slate-500 font-medium">
            {useBn ? `মোট প্রদর্শিত: ${d(filteredRows.length)} টি পণ্য` : `Showing ${filteredRows.length} items`}
          </span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <table className="w-full text-left text-xs whitespace-nowrap">
            <thead className="bg-emerald-800 text-white font-semibold sticky top-0">
              <tr>
                <th className="p-3 text-center w-12">{useBn ? 'ক্রম' : 'SL'}</th>
                <th className="p-3 text-left">{useBn ? 'পণ্যের নাম' : 'Product Name'}</th>
                <th className="p-3 text-right">{useBn ? 'দর (৳)' : 'Rate'}</th>
                <th className="p-3 text-right">{useBn ? 'শুরুতে স্টক' : 'Opening'}</th>
                <th className="p-3 text-right">{useBn ? 'নতুন জমা' : 'In'}</th>
                <th className="p-3 text-right">{useBn ? 'বিক্রয়' : 'Out'}</th>
                <th className="p-3 text-right font-bold">{useBn ? 'মাস শেষে স্টক' : 'Closing'}</th>
                <th className="p-3 text-right">{useBn ? 'সর্বনিম্ন' : 'Min'}</th>
                <th className="p-3 text-right">{useBn ? 'শেষ স্টকের মূল্য (৳)' : 'Stock Value'}</th>
                <th className="p-3 text-right">{useBn ? 'বিক্রয় মূল্য (৳)' : 'Sales Value'}</th>
                <th className="p-3 text-right">{useBn ? 'বর্তমান স্টক' : 'Current'}</th>
                <th className="p-3 text-center">{useBn ? 'অবস্থা' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {filteredRows.map((row) => (
                <tr
                  key={row.index}
                  className="hover:bg-emerald-50/50 dark:hover:bg-slate-700/50 transition duration-150"
                >
                  <td className="p-2.5 text-center text-slate-500 tabular-nums">{d(row.index + 1)}</td>
                  <td className="p-2.5 font-medium text-slate-900 dark:text-white">
                    <button
                      onClick={() => {
                        setCurrentProductIndex(row.index);
                        onSwitchTab?.('ledger', row.index);
                      }}
                      className="hover:text-emerald-600 hover:underline text-left cursor-pointer font-bold"
                      title={useBn ? 'এই পণ্যের খাতা দেখুন' : 'View product ledger'}
                    >
                      {row.product.name}
                    </button>
                  </td>
                  <td className="p-2.5 text-right tabular-nums">{f(row.product.rate)}</td>
                  <td className="p-2.5 text-right tabular-nums">{f(row.stats.opening)}</td>
                  <td className="p-2.5 text-right text-emerald-600 dark:text-emerald-400 font-medium tabular-nums">{f(row.stats.inQty)}</td>
                  <td className="p-2.5 text-right text-rose-600 dark:text-rose-400 font-medium tabular-nums">{f(row.stats.outQty)}</td>
                  <td className="p-2.5 text-right font-bold text-slate-900 dark:text-white tabular-nums">{f(row.stats.closing)}</td>
                  <td className="p-2.5 text-right text-slate-500 tabular-nums">{f(row.product.minStock)}</td>
                  <td className="p-2.5 text-right font-medium tabular-nums">{f(row.stats.closing * row.product.rate)}</td>
                  <td className="p-2.5 text-right font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">{f(row.stats.salesVal)}</td>
                  <td className="p-2.5 text-right font-bold tabular-nums">{f(row.totals.current)}</td>
                  <td className="p-2.5 text-center">{renderStatusBadge(row.status)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-emerald-50 dark:bg-emerald-950/40 font-bold border-t-2 border-emerald-800 text-slate-900 dark:text-white">
              <tr>
                <td className="p-3 text-center">Σ</td>
                <td className="p-3">{useBn ? 'সর্বমোট' : 'Total'}</td>
                <td colSpan={6}></td>
                <td className="p-3 text-right tabular-nums text-blue-700 dark:text-blue-300">৳ {f(grandClosingVal)}</td>
                <td className="p-3 text-right tabular-nums text-emerald-700 dark:text-emerald-300">৳ {f(grandSalesVal)}</td>
                <td></td>
                <td className="p-3 text-center text-xs text-amber-700 dark:text-amber-400">
                  {d(totalFlagged)} {useBn ? 'টি কম স্টক' : 'Low'}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  }

  // 3. ANNUAL REPORT VIEW
  if (tab === 'annual') {
    const annualMatrix = store.products.map((p) =>
      Array.from({ length: 12 }, (_, m) => getProductMonthStats(p, activeYear, m))
    );

    const renderAnnualTable = (title: string, extractor: (s: { opening: number; inQty: number; outQty: number; closing: number; salesVal: number }) => number, showTotal = true) => {
      const monthSums = Array.from({ length: 12 }, (_, m) =>
        annualMatrix.reduce((acc, row) => acc + extractor(row[m]), 0)
      );
      const grandSum = monthSums.reduce((a, b) => a + b, 0);

      return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden mb-6">
          <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 font-bold text-sm text-slate-900 dark:text-white">
            {title} — {d(activeYear)}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left whitespace-nowrap">
              <thead className="bg-emerald-800 text-white font-semibold">
                <tr>
                  <th className="p-2.5 text-center w-10">{useBn ? 'ক্রম' : '#'}</th>
                  <th className="p-2.5 text-left">{useBn ? 'পণ্যের নাম' : 'Product'}</th>
                  {monthNames.map((m, idx) => (
                    <th key={idx} className="p-2.5 text-right">{m.slice(0, 3)}</th>
                  ))}
                  {showTotal && <th className="p-2.5 text-right font-bold">{useBn ? 'বছরের মোট' : 'Year Total'}</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {store.products.map((p, idx) => {
                  const rowValues = annualMatrix[idx].map(extractor);
                  const rowTotal = rowValues.reduce((a, b) => a + b, 0);
                  return (
                    <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                      <td className="p-2 text-center text-slate-500 tabular-nums">{d(idx + 1)}</td>
                      <td className="p-2 font-medium text-slate-900 dark:text-white max-w-[200px] truncate">{p.name}</td>
                      {rowValues.map((val, mIdx) => (
                        <td key={mIdx} className="p-2 text-right tabular-nums text-slate-700 dark:text-slate-300">
                          {val > 0 ? f(val) : '—'}
                        </td>
                      ))}
                      {showTotal && <td className="p-2 text-right font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{f(rowTotal)}</td>}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-emerald-50 dark:bg-emerald-950/50 font-bold border-t-2 border-emerald-800">
                <tr>
                  <td className="p-2.5 text-center">Σ</td>
                  <td className="p-2.5">{useBn ? 'সর্বমোট' : 'Total'}</td>
                  {monthSums.map((sum, mIdx) => (
                    <td key={mIdx} className="p-2.5 text-right tabular-nums">{f(sum)}</td>
                  ))}
                  {showTotal && <td className="p-2.5 text-right tabular-nums text-emerald-700 dark:text-emerald-300">{f(grandSum)}</td>}
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      );
    };

    return (
      <div className="space-y-4">
        <div className="print:hidden flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          {renderYearMonthBar()}
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{useBn ? 'প্রিন্ট' : 'Print'}</span>
          </button>
        </div>

        {renderAnnualTable(useBn ? 'মাসভিত্তিক বিক্রয় (পরিমাণ)' : 'Sales Volume by Month', (s) => s.outQty, true)}
        {renderAnnualTable(useBn ? 'মাসভিত্তিক বিক্রয় মূল্য (৳)' : 'Sales Revenue (৳) by Month', (s) => s.salesVal, true)}
        {renderAnnualTable(useBn ? 'মাস শেষে স্টকের পরিমাণ' : 'Closing Inventory by Month', (s) => s.closing, false)}
      </div>
    );
  }

  // 4. ORDER FORM VIEW
  if (tab === 'order') {
    let orderGrandTotal = 0;
    store.products.forEach((p, idx) => {
      const qty = parseNum(store.orderQuantities[idx]);
      orderGrandTotal += qty * p.rate;
    });

    const filteredProducts = store.products
      .map((p, idx) => ({ product: p, index: idx }))
      .filter((item) => {
        if (!searchQuery.trim()) return true;
        return item.product.name.toLowerCase().includes(searchQuery.toLowerCase());
      });

    return (
      <div className="space-y-4">
        {/* Order Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[200px] print:hidden">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder={useBn ? '🔍 পণ্য খুঁজুন...' : 'Search items...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-300 font-medium">
              {useBn ? 'তারিখ:' : 'Date:'} <b className="tabular-nums">{d(now.toLocaleDateString('en-GB'))}</b>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">{useBn ? 'গ্রাহক:' : 'Customer:'}</span>
              <input
                type="text"
                value={store.customer}
                onChange={(e) =>
                  onUpdateStore((prev) => ({ ...prev, customer: e.target.value }))
                }
                placeholder={useBn ? 'গ্রাহক / প্রতিষ্ঠানের নাম...' : 'Customer name...'}
                className="px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold focus:ring-2 focus:ring-emerald-500 min-w-[180px]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap print:hidden">
            <button
              onClick={handleCreateDocumentFromOrder}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-sm cursor-pointer"
              title="এই অর্ডার থেকে সরাসরি ব্র্যান্ডেড চালান/ইনভয়েস তৈরি করুন"
            >
              <FileText className="w-4 h-4" />
              <span>{useBn ? 'চালান তৈরি করুন' : 'Generate Invoice'}</span>
            </button>

            <button
              onClick={handleCopyOrder}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{useBn ? 'কপি' : 'Copy'}</span>
            </button>

            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{useBn ? 'প্রিন্ট' : 'Print'}</span>
            </button>

            <button
              onClick={handleClearOrders}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 hover:bg-rose-100 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{useBn ? 'মুছুন' : 'Clear'}</span>
            </button>
          </div>
        </div>

        <div className="text-xs text-slate-500 print:hidden">
          💡 {useBn ? 'শুধু হলুদ "অর্ডার পরিমাণ" ঘরে সংখ্যা লিখুন। পণ্যের দর ও মোট মূল্য স্বয়ংক্রিয়ভাবে হিসাব হবে।' : 'Enter quantity in the yellow boxes. Totals calculate automatically.'}
        </div>

        {/* Order Table */}
        <div className="overflow-x-auto bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <table className="w-full text-xs text-left whitespace-nowrap">
            <thead className="bg-emerald-800 text-white font-semibold sticky top-0">
              <tr>
                <th className="p-3 text-center w-12">{useBn ? 'ক্রম' : 'SL'}</th>
                <th className="p-3">{useBn ? 'পণ্য সামগ্রীর নাম' : 'Product Name'}</th>
                <th className="p-3 text-center w-36">{useBn ? 'অর্ডার পরিমাণ' : 'Quantity'}</th>
                <th className="p-3 text-right w-28">{useBn ? `দর (${currencySymbol})` : 'Rate'}</th>
                <th className="p-3 text-right w-36 font-bold">{useBn ? `মোট মূল্য (${currencySymbol})` : 'Total'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
              {filteredProducts.map((item) => {
                const rawQty = store.orderQuantities[item.index];
                const qtyVal = rawQty && rawQty > 0 ? rawQty : '';
                const totalVal = parseNum(qtyVal) * item.product.rate;
                return (
                  <tr key={item.index} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                    <td className="p-2.5 text-center text-slate-500 tabular-nums">{d(item.index + 1)}</td>
                    <td className="p-2.5 font-medium text-slate-900 dark:text-white">{item.product.name}</td>
                    <td className="p-2 text-center">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={qtyVal}
                        placeholder="0"
                        onChange={(e) => {
                          const inputVal = e.target.value;
                          onUpdateStore((prev) => {
                            const nextQuantities = { ...prev.orderQuantities };
                            if (inputVal.trim() === '') {
                              delete nextQuantities[item.index];
                            } else {
                              nextQuantities[item.index] = Math.max(0, parseNum(inputVal));
                            }
                            return {
                              ...prev,
                              orderQuantities: nextQuantities
                            };
                          });
                        }}
                        className="w-24 px-2.5 py-1 text-center font-bold text-slate-900 bg-amber-100 dark:bg-amber-950/40 dark:text-amber-200 border border-amber-300 dark:border-amber-700 rounded-lg focus:ring-2 focus:ring-emerald-500 tabular-nums"
                      />
                    </td>
                    <td className="p-2.5 text-right tabular-nums">{f(item.product.rate)}</td>
                    <td className="p-2.5 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                      {f(totalVal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-emerald-50 dark:bg-emerald-950/40 font-bold border-t-2 border-emerald-800 text-slate-900 dark:text-white">
              <tr>
                <td className="p-3 text-center">Σ</td>
                <td className="p-3">{useBn ? 'সর্বমোট মূল্য' : 'Grand Total'}</td>
                <td colSpan={2}></td>
                <td className="p-3 text-right text-base text-emerald-800 dark:text-emerald-300 tabular-nums">
                  ৳ {f(orderGrandTotal)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    );
  }

  // 5. PRODUCT LEDGER VIEW (পণ্যের খাতা)
  if (tab === 'ledger') {
    const currentProduct = store.products[currentProductIndex];
    if (!currentProduct) {
      return (
        <div className="bg-white dark:bg-slate-800 p-10 rounded-xl border border-slate-200 dark:border-slate-700 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {useBn ? 'কোনো পণ্য পাওয়া যায়নি। নতুন পণ্য যোগ করুন।' : 'No products found.'}
          </p>
          <button
            onClick={() => setShowAddProductModal(true)}
            className="px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
          >
            + {useBn ? 'নতুন পণ্য যোগ করুন' : 'Add Product'}
          </button>
        </div>
      );
    }

    const calcRows = getProductCalculation(currentProduct);
    const totals = getProductTotals(currentProduct);
    const status = getStockStatus(totals.current, currentProduct.minStock);

    return (
      <div className="space-y-4">
        {/* Product selector toolbar */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="flex items-center gap-2">
            <select
              value={currentProductIndex}
              onChange={(e) => setCurrentProductIndex(Number(e.target.value))}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white max-w-[320px] focus:ring-2 focus:ring-emerald-500"
            >
              {store.products.map((p, idx) => (
                <option key={idx} value={idx}>
                  {d(idx + 1)}. {p.name}
                </option>
              ))}
            </select>

            <button
              onClick={() =>
                setCurrentProductIndex((prev) => (prev - 1 + store.products.length) % store.products.length)
              }
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 transition cursor-pointer"
              title="পূর্ববর্তী পণ্য"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() =>
                setCurrentProductIndex((prev) => (prev + 1) % store.products.length)
              }
              className="p-2 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 transition cursor-pointer"
              title="পরবর্তী পণ্য"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{useBn ? 'প্রিন্ট' : 'Print'}</span>
            </button>
            <button
              onClick={() => setShowAddProductModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{useBn ? 'নতুন পণ্য' : 'Add Item'}</span>
            </button>
            <button
              onClick={handleDeleteCurrentProduct}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 hover:bg-rose-100 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{useBn ? 'মুছুন' : 'Delete'}</span>
            </button>
          </div>
        </div>

        {/* Product Details Header card */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-1">
              <label className="text-[11px] font-medium text-slate-500">{useBn ? 'পণ্যের নাম' : 'Product Name'}</label>
              <input
                type="text"
                value={currentProduct.name}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdateStore((prev) => ({
                    ...prev,
                    products: prev.products.map((p, idx) =>
                      idx === currentProductIndex ? { ...p, name: val } : p
                    )
                  }));
                }}
                className="w-full px-3 py-1.5 mt-0.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-500">{useBn ? `দর (${currencySymbol})` : 'Unit Rate'}</label>
              <input
                type="number"
                value={currentProduct.rate}
                onChange={(e) => {
                  const val = parseNum(e.target.value);
                  onUpdateStore((prev) => ({
                    ...prev,
                    products: prev.products.map((p, idx) =>
                      idx === currentProductIndex ? { ...p, rate: val } : p
                    )
                  }));
                }}
                className="w-full px-3 py-1.5 mt-0.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-amber-50 dark:bg-amber-950/40 text-sm font-semibold tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-500">{useBn ? 'প্রারম্ভিক স্টক' : 'Opening Stock'}</label>
              <input
                type="number"
                value={currentProduct.opening}
                onChange={(e) => {
                  const val = parseNum(e.target.value);
                  onUpdateStore((prev) => ({
                    ...prev,
                    products: prev.products.map((p, idx) =>
                      idx === currentProductIndex ? { ...p, opening: val } : p
                    )
                  }));
                }}
                className="w-full px-3 py-1.5 mt-0.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-amber-50 dark:bg-amber-950/40 text-sm font-semibold tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-500">{useBn ? 'সর্বনিম্ন সতর্কতা স্টক' : 'Min Alert Stock'}</label>
              <input
                type="number"
                value={currentProduct.minStock}
                onChange={(e) => {
                  const val = parseNum(e.target.value);
                  onUpdateStore((prev) => ({
                    ...prev,
                    products: prev.products.map((p, idx) =>
                      idx === currentProductIndex ? { ...p, minStock: val } : p
                    )
                  }));
                }}
                className="w-full px-3 py-1.5 mt-0.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-amber-50 dark:bg-amber-950/40 text-sm font-semibold tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Product KPI strip */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div className="text-xs text-slate-500">{useBn ? 'মোট জমা' : 'Total In'}</div>
            <div className="text-xl font-bold mt-1 text-emerald-600 tabular-nums">{f(totals.totalIn)}</div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div className="text-xs text-slate-500">{useBn ? 'মোট বিক্রয়' : 'Total Out'}</div>
            <div className="text-xl font-bold mt-1 text-rose-600 tabular-nums">{f(totals.totalOut)}</div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div className="text-xs text-slate-500">{useBn ? 'বর্তমান স্টক' : 'Current Stock'}</div>
            <div className="text-xl font-bold mt-1 text-slate-900 dark:text-white tabular-nums flex items-center justify-between">
              <span>{f(totals.current)}</span>
              {renderStatusBadge(status)}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div className="text-xs text-slate-500">{useBn ? 'বর্তমান স্টক মূল্য' : 'Stock Value'}</div>
            <div className="text-xl font-bold mt-1 text-blue-600 tabular-nums">৳ {f(totals.current * currentProduct.rate)}</div>
          </div>

          <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div className="text-xs text-slate-500">{useBn ? 'মোট বিক্রয় মূল্য' : 'Total Sales'}</div>
            <div className="text-xl font-bold mt-1 text-purple-600 tabular-nums">৳ {f(totals.totalOut * currentProduct.rate)}</div>
          </div>
        </div>

        {/* Ledger table */}
        <div className="space-y-2">
          <div className="text-xs text-slate-500">
            {useBn
              ? 'তারিখ না দিলে আগের লাইনের তারিখ ধরা হয়; আগের অবশিষ্ট পরের লাইনের "পূর্বের জমা" হয়।'
              : 'Previous remaining carries forward into the next row.'}
          </div>

          <div className="overflow-x-auto bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm max-h-[55vh]">
            <table className="w-full text-xs text-left whitespace-nowrap">
              <thead className="bg-emerald-800 text-white font-semibold sticky top-0 z-10">
                <tr>
                  <th className="p-3 w-32">{useBn ? 'তারিখ' : 'Date'}</th>
                  <th className="p-3 text-right">{useBn ? 'পূর্বের জমা' : 'Prev'}</th>
                  <th className="p-3 text-center w-28">{useBn ? 'নতুন জমা' : 'In'}</th>
                  <th className="p-3 text-center w-28">{useBn ? 'বিক্রয়' : 'Out'}</th>
                  <th className="p-3 text-right font-bold">{useBn ? 'অবশিষ্ট' : 'Balance'}</th>
                  <th className="p-3 text-right">{useBn ? 'দর (৳)' : 'Rate'}</th>
                  <th className="p-3 text-right">{useBn ? 'বিক্রয় মূল্য (৳)' : 'Sales Val'}</th>
                  <th className="p-3">{useBn ? 'মন্তব্য' : 'Remarks'}</th>
                  <th className="p-3 text-center w-10 print:hidden"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {currentProduct.entries.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-6 text-center text-slate-400">
                      {useBn
                        ? 'এখনও কোনো লেনদেন যুক্ত করা হয়নি — নিচের "নতুন লাইন যুক্ত করুন" বাটনে ক্লিক করুন।'
                        : 'No ledger entries yet. Click "+ Add Entry Line" below.'}
                    </td>
                  </tr>
                ) : (
                  currentProduct.entries.map((entry, idx) => {
                    const calcRow = calcRows[idx];
                    return (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                        <td className="p-2">
                          <input
                            type="date"
                            value={entry.date}
                            onChange={(e) => handleLedgerCellEdit(idx, 0, e.target.value)}
                            className="px-2 py-1 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-xs"
                          />
                        </td>
                        <td className="p-2 text-right tabular-nums text-slate-500 font-medium">{f(calcRow.pre)}</td>
                        <td className="p-2 text-center">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={entry.inQty || ''}
                            placeholder="0"
                            onChange={(e) => handleLedgerCellEdit(idx, 1, e.target.value)}
                            className="w-20 px-2 py-1 text-center font-bold text-emerald-700 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded tabular-nums"
                          />
                        </td>
                        <td className="p-2 text-center">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={entry.outQty || ''}
                            placeholder="0"
                            onChange={(e) => handleLedgerCellEdit(idx, 2, e.target.value)}
                            className="w-20 px-2 py-1 text-center font-bold text-rose-700 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded tabular-nums"
                          />
                        </td>
                        <td className="p-2 text-right font-bold text-slate-900 dark:text-white tabular-nums">
                          {f(calcRow.rem)}
                        </td>
                        <td className="p-2 text-right tabular-nums text-slate-500">
                          {calcRow.outQty > 0 ? f(currentProduct.rate) : '—'}
                        </td>
                        <td className="p-2 text-right font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                          {calcRow.outQty > 0 ? f(calcRow.outQty * currentProduct.rate) : '0'}
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={entry.remarks}
                            placeholder={useBn ? 'চালান নং বা মন্তব্য...' : 'Notes...'}
                            onChange={(e) => handleLedgerCellEdit(idx, 3, e.target.value)}
                            className="w-full px-2 py-1 border border-slate-200 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-xs"
                          />
                        </td>
                        <td className="p-2 text-center print:hidden">
                          <button
                            onClick={() => handleDeleteLedgerRow(idx)}
                            className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                            title="মুছুন"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="pt-2 print:hidden">
            <button
              onClick={handleAddLedgerRow}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-emerald-700 text-white hover:bg-emerald-800 transition cursor-pointer shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>{useBn ? '＋ নতুন লাইন যুক্ত করুন' : '+ Add Entry Line'}</span>
            </button>
          </div>
        </div>

        {/* Product monthly breakdown */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm mt-6">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white mb-3">
            {currentProduct.name} — {useBn ? `মাসভিত্তিক সারসংক্ষেপ (${d(activeYear)})` : `Monthly Summary (${activeYear})`}
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left whitespace-nowrap">
              <thead className="bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-semibold">
                <tr>
                  <th className="p-2">{useBn ? 'মাস' : 'Month'}</th>
                  <th className="p-2 text-right">{useBn ? 'শুরুতে স্টক' : 'Opening'}</th>
                  <th className="p-2 text-right">{useBn ? 'নতুন জমা' : 'In'}</th>
                  <th className="p-2 text-right">{useBn ? 'বিক্রয়' : 'Out'}</th>
                  <th className="p-2 text-right font-bold">{useBn ? 'মাস শেষে স্টক' : 'Closing'}</th>
                  <th className="p-2 text-right">{useBn ? 'বিক্রয় মূল্য (৳)' : 'Sales Value (৳)'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {monthNames.map((mName, mIdx) => {
                  const mStats = getProductMonthStats(currentProduct, activeYear, mIdx);
                  return (
                    <tr key={mIdx} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                      <td className="p-2 font-medium">{mName}</td>
                      <td className="p-2 text-right tabular-nums">{f(mStats.opening)}</td>
                      <td className="p-2 text-right text-emerald-600 font-medium tabular-nums">{f(mStats.inQty)}</td>
                      <td className="p-2 text-right text-rose-600 font-medium tabular-nums">{f(mStats.outQty)}</td>
                      <td className="p-2 text-right font-bold tabular-nums">{f(mStats.closing)}</td>
                      <td className="p-2 text-right text-emerald-700 font-medium tabular-nums">{f(mStats.salesVal)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Product Modal */}
        {showAddProductModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 dark:border-slate-700 animate-in fade-in zoom-in-95">
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
                {useBn ? 'নতুন পণ্য যোগ করুন' : 'Add New Product'}
              </h3>
              <form onSubmit={handleCreateNewProduct} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {useBn ? 'পণ্যের নাম' : 'Product Name'} *
                  </label>
                  <input
                    type="text"
                    required
                    value={newProductName}
                    onChange={(e) => setNewProductName(e.target.value)}
                    placeholder={useBn ? 'যেমন: চিনি - ১ কেজি' : 'e.g. Sugar - 1 KG'}
                    className="w-full px-3 py-2 mt-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {useBn ? 'দর (টাকা)' : 'Rate (৳)'}
                    </label>
                    <input
                      type="number"
                      value={newProductRate || ''}
                      onChange={(e) => setNewProductRate(parseNum(e.target.value))}
                      placeholder="0"
                      className="w-full px-3 py-2 mt-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {useBn ? 'প্রারম্ভিক স্টক' : 'Initial Stock'}
                    </label>
                    <input
                      type="number"
                      value={newProductOpening || ''}
                      onChange={(e) => setNewProductOpening(parseNum(e.target.value))}
                      placeholder="0"
                      className="w-full px-3 py-2 mt-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-sm focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddProductModal(false)}
                    className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    {useBn ? 'বাতিল' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition cursor-pointer"
                  >
                    {useBn ? 'যুক্ত করুন' : 'Add Item'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
};
