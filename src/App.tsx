import React, { useState, useEffect, useRef } from 'react';
import { User } from 'firebase/auth';
import { Navbar } from './components/Navbar';
import { StockKhata } from './components/StockKhata';
import { DocDesigner } from './components/DocDesigner';
import { DocumentGallery } from './components/DocumentGallery';
import { GoogleDriveModal } from './components/GoogleDriveModal';
import { CollabModal } from './components/CollabModal';
import { SettingsModal } from './components/SettingsModal';
import { OfflineIndicator } from './components/PWAInstallButton';
import { DocumentThemeColor } from './utils/themePalettes';
import {
  StockStore,
  CustomDocument,
  RoomCollaborator,
  RoomChatMessage
} from './types';
import {
  INITIAL_PRODUCTS,
  DEFAULT_TEMPLATES
} from './utils/constants';
import { initAuth } from './services/firebaseAuth';
import { collabService } from './services/collab';

const STOCK_KEY = 'stock_khata_v3';
const DOCS_KEY = 'dockhata_documents_v1';
const SETTINGS_KEY = 'dockhata_settings_v1';

export default function App() {
  // 1. Initial State Loading from LocalStorage (Robust Offline Persistence)
  const [stockStore, setStockStore] = useState<StockStore>(() => {
    try {
      const saved = localStorage.getItem(STOCK_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.P) {
          // Map legacy format from user's snippet
          const mapped = parsed.P.map((item: any) => ({
            name: item.n,
            rate: item.r || 0,
            opening: item.o || 0,
            minStock: item.m || 5,
            entries: (item.e || []).map((e: any) => ({
              date: e[0] || '',
              inQty: Number(e[1] || 0),
              outQty: Number(e[2] || 0),
              remarks: e[3] || ''
            }))
          }));
          return {
            products: mapped,
            customer: parsed.cust || '',
            orderQuantities: parsed.q || {},
            version: 3,
            darkMode: !!parsed.dark
          };
        }
        if (parsed.products) return parsed;
      }
    } catch (e) {
      console.error('Failed to load local stock data', e);
    }
    return {
      products: INITIAL_PRODUCTS,
      customer: '',
      orderQuantities: {},
      version: 3,
      darkMode: false
    };
  });

  const [customDocuments, setCustomDocuments] = useState<CustomDocument[]>(() => {
    try {
      const saved = localStorage.getItem(DOCS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('Failed to load local docs', e);
    }
    return DEFAULT_TEMPLATES;
  });

  const [currentDoc, setCurrentDoc] = useState<CustomDocument>(() => {
    try {
      const savedSettings = localStorage.getItem(SETTINGS_KEY);
      const activeId = savedSettings ? JSON.parse(savedSettings).activeDocId : null;
      if (activeId) {
        const found = customDocuments.find((d) => d.id === activeId);
        if (found) return found;
      }
    } catch {
      // fallback
    }
    return customDocuments[0] || DEFAULT_TEMPLATES[0];
  });
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [activeProductIndex, setActiveProductIndex] = useState<number>(0);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) {
      try {
        return !!JSON.parse(saved).darkMode;
      } catch {
        // fallback
      }
    }
    return false;
  });

  const [useBnDigits, setUseBnDigits] = useState<boolean>(() => {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).useBnDigits !== false;
      } catch {
        // fallback
      }
    }
    return true;
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);

  // Google Drive & Auth state
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isDriveModalOpen, setIsDriveModalOpen] = useState<boolean>(false);

  // Settings & Theme Palette state
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState<boolean>(false);
  const [defaultThemeColor, setDefaultThemeColor] = useState<DocumentThemeColor>(() => {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.defaultThemeColor) return parsed.defaultThemeColor;
      } catch {}
    }
    return 'navy';
  });

  const [defaultPaperSize, setDefaultPaperSize] = useState<'a4' | 'letter' | 'pos_80mm' | 'memo_half'>(() => {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.defaultPaperSize) return parsed.defaultPaperSize;
      } catch {}
    }
    return 'a4';
  });

  const [currencySymbol, setCurrencySymbol] = useState<string>(() => {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.currencySymbol) return parsed.currencySymbol;
      } catch {}
    }
    return '৳';
  });

  // Real-time Collaboration state
  const [isCollabModalOpen, setIsCollabModalOpen] = useState<boolean>(false);
  const [roomId, setRoomId] = useState<string>('main-store');
  const [collabUsers, setCollabUsers] = useState<RoomCollaborator[]>([]);
  const [collabStatus, setCollabStatus] = useState<'connected' | 'connecting' | 'disconnected'>('disconnected');
  const [chatMessages, setChatMessages] = useState<RoomChatMessage[]>([]);
  const lastSyncedStockJsonRef = useRef<string>(JSON.stringify(stockStore));
  const lastSyncedDocJsonRef = useRef<string>(JSON.stringify(currentDoc));
  const currentDocRef = useRef<CustomDocument>(currentDoc);
  currentDocRef.current = currentDoc;

  // Toast notifier
  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimeoutRef.current) window.clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  // Dark Mode & Settings side effect
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        darkMode,
        useBnDigits,
        defaultThemeColor,
        defaultPaperSize,
        currencySymbol,
        activeDocId: currentDoc.id
      })
    );
  }, [darkMode, useBnDigits, defaultThemeColor, defaultPaperSize, currencySymbol, currentDoc.id]);

  // Persist stockStore to localStorage
  useEffect(() => {
    const stockJson = JSON.stringify(stockStore);
    try {
      localStorage.setItem(STOCK_KEY, stockJson);
    } catch (e) {
      console.error('LocalStorage write error', e);
    }

    // Broadcast change to room only if it originated locally
    if (stockJson !== lastSyncedStockJsonRef.current) {
      lastSyncedStockJsonRef.current = stockJson;
      collabService.sendDocChange({
        type: 'stock_update',
        store: stockStore
      });
    }
  }, [stockStore]);

  // Persist customDocuments to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(DOCS_KEY, JSON.stringify(customDocuments));
    } catch (e) {
      console.error('LocalStorage write error', e);
    }
  }, [customDocuments]);

  // Sync active document change
  const handleUpdateActiveDoc = (updatedDoc: CustomDocument) => {
    const docJson = JSON.stringify(updatedDoc);
    setCurrentDoc(updatedDoc);
    setCustomDocuments((prev) => {
      const exists = prev.some((d) => d.id === updatedDoc.id);
      return exists
        ? prev.map((d) => (d.id === updatedDoc.id ? updatedDoc : d))
        : [updatedDoc, ...prev];
    });

    // Broadcast to room if changed locally
    if (docJson !== lastSyncedDocJsonRef.current) {
      lastSyncedDocJsonRef.current = docJson;
      collabService.sendDocChange({
        type: 'doc_designer_update',
        doc: updatedDoc
      });
    }
  };

  // Setup Firebase Auth listener on mount
  useEffect(() => {
    initAuth(
      (user) => setAuthUser(user),
      () => setAuthUser(null)
    );
  }, []);

  // Setup Real-time Collaboration on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialRoom = params.get('room') || 'main-store';
    setRoomId(initialRoom);

    collabService.onConnectionChange = (status) => setCollabStatus(status);
    collabService.onUsersChange = (users) => setCollabUsers(users);
    collabService.onChatMessage = (msg) => setChatMessages((prev) => [...prev, msg]);

    const applyRemoteDoc = (remoteDoc: CustomDocument) => {
      lastSyncedDocJsonRef.current = JSON.stringify(remoteDoc);
      setCurrentDoc(remoteDoc);
      setCustomDocuments((prev) => {
        const exists = prev.some((d) => d.id === remoteDoc.id);
        return exists
          ? prev.map((d) => (d.id === remoteDoc.id ? remoteDoc : d))
          : [remoteDoc, ...prev];
      });
    };

    collabService.onStateInit = (docState: { stockUpdate?: any; docUpdate?: any }) => {
      if (docState?.stockUpdate?.store) {
        lastSyncedStockJsonRef.current = JSON.stringify(docState.stockUpdate.store);
        setStockStore(docState.stockUpdate.store);
      }
      if (docState?.docUpdate?.doc) {
        applyRemoteDoc(docState.docUpdate.doc);
      }
    };

    collabService.onDocChange = (payload: any) => {
      if (payload?.type === 'stock_update' && payload.store) {
        lastSyncedStockJsonRef.current = JSON.stringify(payload.store);
        setStockStore(payload.store);
        showToast('👥 সহকর্মী স্টক খাতা আপডেট করেছেন');
      } else if (payload?.type === 'doc_designer_update' && payload.doc) {
        applyRemoteDoc(payload.doc);
        showToast(`👥 সহকর্মী "${payload.doc.title}" সম্পাদনা করেছেন`);
      }
    };

    collabService.joinRoom(initialRoom, currentDocRef.current.id);

    return () => {
      collabService.destroy();
    };
  }, []);

  // Offline JSON Download Backup
  const handleBackupJson = () => {
    const fullBackup = {
      app: 'DocKhata_Pro',
      exportedAt: new Date().toISOString(),
      stockStore,
      customDocuments,
      version: 3
    };
    const blob = new Blob([JSON.stringify(fullBackup, null, 2)], {
      type: 'application/json'
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `dockhata-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    showToast('অফলাইন ব্যাকআপ ফাইল ডাউনলোড হয়েছে ✓');
  };

  // Offline JSON Restore
  const handleRestoreJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string);
        if (parsed.stockStore?.products) {
          setStockStore(parsed.stockStore);
        }
        if (Array.isArray(parsed.customDocuments) && parsed.customDocuments.length > 0) {
          setCustomDocuments(parsed.customDocuments);
          setCurrentDoc(parsed.customDocuments[0]);
        }
        if (parsed.P && Array.isArray(parsed.P)) {
          // Legacy format
          const mapped = parsed.P.map((item: any) => ({
            name: item.n,
            rate: item.r || 0,
            opening: item.o || 0,
            minStock: item.m || 5,
            entries: (item.e || []).map((entry: any) => ({
              date: entry[0] || '',
              inQty: Number(entry[1] || 0),
              outQty: Number(entry[2] || 0),
              remarks: entry[3] || ''
            }))
          }));
          setStockStore({
            products: mapped,
            customer: parsed.cust || '',
            orderQuantities: parsed.q || {},
            version: 3
          });
        }
        showToast('ডেটা সফলভাবে রিস্টোর হয়েছে ✓');
      } catch {
        showToast('ভুল ফাইল ফরম্যাট! সঠিক JSON ব্যাকআপ ফাইল নির্বাচন করুন।');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Google Drive cloud restore handler
  const handleRestoreFromCloud = (restoredData: any) => {
    if (restoredData?.stockStore?.products) {
      setStockStore(restoredData.stockStore);
    }
    if (Array.isArray(restoredData?.customDocuments) && restoredData.customDocuments.length > 0) {
      setCustomDocuments(restoredData.customDocuments);
      setCurrentDoc(restoredData.customDocuments[0]);
    }
    if (Array.isArray(restoredData?.products)) {
      setStockStore({
        products: restoredData.products,
        customer: restoredData.customer || '',
        orderQuantities: restoredData.orderQuantities || {},
        version: 3
      });
    }
  };

  // Handler for user selecting document color palette / theme
  const handleSelectTheme = (newTheme: DocumentThemeColor) => {
    setDefaultThemeColor(newTheme);
    if (currentDoc) {
      handleUpdateActiveDoc({
        ...currentDoc,
        style: {
          ...currentDoc.style,
          themeColor: newTheme
        }
      });
    }
  };

  // 1-Click transfer from Order Form to Document Designer
  const handleSendOrderToDesigner = (
    customerName: string,
    items: Array<{ name: string; qty: number; rate: number; total: number }>
  ) => {
    const newDocId = 'inv-' + Date.now();
    const rows = items.map((it, idx) => ({
      id: `r_${idx}`,
      item: it.name,
      qty: it.qty,
      unit: 'পিস',
      rate: it.rate,
      total: it.total
    }));

    const generatedInvoice: CustomDocument = {
      id: newDocId,
      type: 'invoice',
      title: 'বিক্রয় চালান ও ক্যাশ মেমো',
      docNumber: `INV-${Date.now().toString().slice(-4)}`,
      date: new Date().toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      status: 'issued',
      company: {
        name: 'আইরিন এন্টারপ্রাইজ এন্ড ট্রেডার্স',
        tagline: 'গুণগত মানের নিত্যপ্রয়োজনীয় পণ্যের নির্ভরযোগ্য পরিবেশক',
        address: 'দোকান নং #১২, পাইকারি বাজার, ঢাকা-১২০৫',
        phone: '+৮৮০ ১৭০০-০০০০০০',
        email: 'irenenterprise91@gmail.com',
        tradeLicense: 'TRAD/DNCC/021948',
        binVat: 'BIN: 001928475'
      },
      client: {
        name: customerName || 'সম্মানিত ক্রেতা',
        company: '',
        address: '',
        phone: '',
        email: '',
        notes: 'অর্ডার ফর্ম থেকে সরাসরি প্রস্তুতকৃত'
      },
      columns: [
        { id: 'item', label: 'পণ্যের বিবরণ', type: 'text', align: 'left', width: '45%' },
        { id: 'qty', label: 'পরিমাণ', type: 'number', align: 'center', width: '15%' },
        { id: 'rate', label: `দর (${currencySymbol})`, type: 'number', align: 'right', width: '20%' },
        { id: 'total', label: `মোট (${currencySymbol})`, type: 'number', align: 'right', width: '20%', isCalculated: true }
      ],
      rows,
      calculations: {
        taxRate: 0,
        discountType: 'flat',
        discountValue: 0,
        shippingFee: 0,
        paidAmount: items.reduce((s, x) => s + x.total, 0),
        autoSumTotal: true
      },
      style: {
        paperSize: defaultPaperSize,
        themeColor: defaultThemeColor,
        showBorder: true,
        showWatermark: true,
        watermarkText: 'পরিশোধিত / PAID',
        showStamp: true,
        stampTitle: 'নগদ আদায় / PAID',
        showQrCode: true,
        qrContent: `INV | Customer: ${customerName}`
      },
      paymentInfo: {
        bkash: '০১৭০০-০০০০০০',
        nagad: '০১৮০০-০০০০০০',
        bankName: '',
        accountNo: '',
        accountName: ''
      },
      terms: '১. বিক্রিত পণ্য ফেরতযোগ্য নহে।',
      notes: 'আমাদের সাথে থাকার জন্য ধন্যবাদ!',
      signatures: [
        { id: 's1', title: 'ক্রেতার স্বাক্ষর', name: customerName },
        { id: 's2', title: 'অনুমোদিত স্বাক্ষরকারী', name: 'অফিস ইনচার্জ' }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    handleUpdateActiveDoc(generatedInvoice);
    setActiveTab('designer');
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        useBnDigits={useBnDigits}
        setUseBnDigits={setUseBnDigits}
        onOpenSettingsModal={() => setIsSettingsModalOpen(true)}
        onOpenDriveModal={() => setIsDriveModalOpen(true)}
        onOpenCollabModal={() => setIsCollabModalOpen(true)}
        onBackupJson={handleBackupJson}
        onRestoreJson={handleRestoreJson}
        collabUsers={collabUsers}
        collabStatus={collabStatus}
        driveUserEmail={authUser?.email}
        onToast={showToast}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1550px] w-full mx-auto p-4 md:p-6 print:p-0">
        {/* Tab Views */}
        {['dashboard', 'summary', 'annual', 'order', 'ledger'].includes(activeTab) && (
          <StockKhata
            tab={activeTab as any}
            store={stockStore}
            onUpdateStore={setStockStore}
            useBn={useBnDigits}
            currencySymbol={currencySymbol}
            currentProductIndex={activeProductIndex}
            onSelectProductIndex={setActiveProductIndex}
            onSwitchTab={(targetTab, prodIdx) => {
              if (prodIdx !== undefined) setActiveProductIndex(prodIdx);
              setActiveTab(targetTab);
            }}
            onSendOrderToDesigner={handleSendOrderToDesigner}
            onToast={showToast}
          />
        )}

        {activeTab === 'designer' && (
          <DocDesigner
            document={currentDoc}
            stockProducts={stockStore.products}
            onUpdateDoc={handleUpdateActiveDoc}
            onSaveToLibrary={(doc) => {
              setCustomDocuments((prev) => {
                const index = prev.findIndex((d) => d.id === doc.id);
                if (index >= 0) {
                  const updated = [...prev];
                  updated[index] = doc;
                  return updated;
                }
                return [doc, ...prev];
              });
            }}
            useBn={useBnDigits}
            currencySymbol={currencySymbol}
            onToast={showToast}
          />
        )}

        {activeTab === 'gallery' && (
          <DocumentGallery
            documents={customDocuments}
            onOpenDoc={(doc) => {
              setCurrentDoc(doc);
              setActiveTab('designer');
            }}
            onNewDoc={() => {
              const newBlankDoc: CustomDocument = {
                id: 'doc-' + Date.now(),
                type: 'custom',
                title: 'নতুন কাস্টম ডকুমেন্ট',
                docNumber: `DOC-${Date.now().toString().slice(-4)}`,
                date: new Date().toISOString().slice(0, 10),
                status: 'draft',
                company: currentDoc.company,
                client: {
                  name: '',
                  company: '',
                  address: '',
                  phone: '',
                  email: '',
                  notes: ''
                },
                columns: [
                  { id: 'item', label: 'বিবরণ', type: 'text', align: 'left', width: '50%' },
                  { id: 'qty', label: 'পরিমাণ', type: 'number', align: 'center', width: '20%' },
                  { id: 'rate', label: `দর (${currencySymbol})`, type: 'number', align: 'right', width: '30%' }
                ],
                rows: [
                  { id: 'r1', item: '', qty: 1, rate: 0 }
                ],
                calculations: {
                  taxRate: 0,
                  discountType: 'flat',
                  discountValue: 0,
                  shippingFee: 0,
                  paidAmount: 0,
                  autoSumTotal: true
                },
                style: {
                  paperSize: defaultPaperSize,
                  themeColor: defaultThemeColor,
                  showBorder: true,
                  showWatermark: false,
                  watermarkText: '',
                  showStamp: false,
                  stampTitle: 'অনুমোদিত',
                  showQrCode: false,
                  qrContent: ''
                },
                paymentInfo: {
                  bkash: '',
                  nagad: '',
                  bankName: '',
                  accountNo: '',
                  accountName: ''
                },
                terms: '',
                notes: '',
                signatures: [
                  { id: 's1', title: 'অনুমোদিত স্বাক্ষরকারী', name: '' }
                ],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
              };
              handleUpdateActiveDoc(newBlankDoc);
              setActiveTab('designer');
              showToast('নতুন ফাঁকা ডকুমেন্ট তৈরি হয়েছে ✓');
            }}
            onDuplicateDoc={(doc) => {
              const duplicated: CustomDocument = {
                ...doc,
                id: 'doc-' + Date.now(),
                title: `${doc.title} (কপি)`,
                docNumber: `${doc.docNumber}-COPY`,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
              };
              setCustomDocuments((prev) => [duplicated, ...prev]);
              showToast('ডকুমেন্টের অনুলিপি তৈরি হয়েছে ✓');
            }}
            onDeleteDoc={(docId) => {
              if (window.confirm('এই ডকুমেন্টটি মুছে ফেলতে চান?')) {
                setCustomDocuments((prev) => {
                  const remaining = prev.filter((d) => d.id !== docId);
                  if (currentDoc.id === docId) {
                    setCurrentDoc(remaining[0] || DEFAULT_TEMPLATES[0]);
                  }
                  return remaining;
                });
                showToast('ডকুমেন্ট মুছে ফেলা হয়েছে');
              }
            }}
            useBn={useBnDigits}
            currencySymbol={currencySymbol}
          />
        )}
      </main>

      {/* Offline mode indicator */}
      <OfflineIndicator useBn={useBnDigits} />

      {/* Floating Status Notification / Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-950 text-white px-5 py-2.5 rounded-full text-xs font-semibold shadow-2xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2 flex items-center gap-2 print:hidden">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Document Theme & Settings Modal */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        selectedTheme={defaultThemeColor}
        onSelectTheme={handleSelectTheme}
        defaultPaperSize={defaultPaperSize}
        onChangeDefaultPaperSize={(size) => {
          setDefaultPaperSize(size);
          if (currentDoc) {
            handleUpdateActiveDoc({
              ...currentDoc,
              style: { ...currentDoc.style, paperSize: size }
            });
          }
        }}
        currencySymbol={currencySymbol}
        onChangeCurrencySymbol={setCurrencySymbol}
        useBn={useBnDigits}
        onToast={showToast}
      />

      {/* Google Drive Backup Modal */}
      <GoogleDriveModal
        isOpen={isDriveModalOpen}
        onClose={() => setIsDriveModalOpen(false)}
        user={authUser}
        onUserChange={setAuthUser}
        currentAppData={{ stockStore, customDocuments }}
        onRestoreData={handleRestoreFromCloud}
        useBn={useBnDigits}
        onToast={showToast}
      />

      {/* Real-time Collaboration Modal */}
      <CollabModal
        isOpen={isCollabModalOpen}
        onClose={() => setIsCollabModalOpen(false)}
        roomId={roomId}
        onJoinRoom={(newRoom) => {
          setRoomId(newRoom);
          collabService.joinRoom(newRoom, currentDoc.id);
        }}
        currentUser={collabService.getUser()}
        onUpdateUserName={(name) => collabService.setUserName(name)}
        collabUsers={collabUsers}
        collabStatus={collabStatus}
        chatMessages={chatMessages}
        onSendMessage={(text) => collabService.sendChat(text)}
        useBn={useBnDigits}
        onToast={showToast}
      />
    </div>
  );
}
