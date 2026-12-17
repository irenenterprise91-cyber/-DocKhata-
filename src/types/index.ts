export interface ProductEntry {
  date: string;
  inQty: number;
  outQty: number;
  remarks: string;
}

export interface Product {
  name: string;
  rate: number;
  opening: number;
  minStock: number;
  entries: ProductEntry[];
}

export interface StockStore {
  products: Product[];
  customer: string;
  orderQuantities: Record<number, number>;
  version: number;
  darkMode?: boolean;
}

import type { DocumentThemeColor } from '../utils/themePalettes';

export interface DocumentColumn {
  id: string;
  label: string;
  type: 'text' | 'number';
  align: 'left' | 'right' | 'center';
  width?: string;
  isCalculated?: boolean; // if rate * qty = total
}

export interface DocumentRow {
  id: string;
  [key: string]: string | number;
}

export interface DocumentSignature {
  id: string;
  title: string;
  name: string;
}

export interface CustomDocument {
  id: string;
  type: 'invoice' | 'cash_memo' | 'stock_ledger' | 'quotation' | 'delivery_chalan' | 'letterhead' | 'custom';
  title: string;
  docNumber: string;
  date: string;
  dueDate?: string;
  status: 'draft' | 'issued' | 'paid' | 'delivered';
  company: {
    name: string;
    tagline: string;
    address: string;
    phone: string;
    email: string;
    tradeLicense: string;
    binVat: string;
    logoUrl?: string;
  };
  client: {
    name: string;
    company: string;
    address: string;
    phone: string;
    email: string;
    notes: string;
  };
  columns: DocumentColumn[];
  rows: DocumentRow[];
  calculations: {
    taxRate: number; // in %
    discountType: 'percentage' | 'flat';
    discountValue: number;
    shippingFee: number;
    paidAmount: number;
    autoSumTotal: boolean;
  };
  style: {
    paperSize: 'a4' | 'letter' | 'pos_80mm' | 'memo_half';
    themeColor: DocumentThemeColor;
    showBorder: boolean;
    showWatermark: boolean;
    watermarkText: string;
    showStamp: boolean;
    stampTitle: string;
    showQrCode: boolean;
    qrContent: string;
  };
  paymentInfo: {
    bkash: string;
    nagad: string;
    bankName: string;
    accountNo: string;
    accountName: string;
  };
  terms: string;
  notes: string;
  signatures: DocumentSignature[];
  createdAt: string;
  updatedAt: string;
}

export interface RoomCollaborator {
  id: string;
  name: string;
  color: string;
  activeDocId?: string;
}

export interface RoomChatMessage {
  senderId: string;
  senderName: string;
  color: string;
  text: string;
  time: string;
}
