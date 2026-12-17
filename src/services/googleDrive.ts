import { getAccessToken, clearAccessToken } from './firebaseAuth';

export interface DriveBackupFile {
  id: string;
  name: string;
  modifiedTime: string;
  size?: string;
}

export class AuthExpiredError extends Error {
  constructor(message = 'গুগল সেশন মেয়াদোত্তীর্ণ হয়েছে। অনুগ্রহ করে পুনরায় সাইন-ইন করুন।') {
    super(message);
    this.name = 'AuthExpiredError';
  }
}

async function handleAuthError(response: Response) {
  if (response.status === 401 || response.status === 403) {
    clearAccessToken();
    if (response.status === 401) {
      throw new AuthExpiredError();
    }
  }
}

export const listDriveBackups = async (): Promise<DriveBackupFile[]> => {
  const token = await getAccessToken();
  if (!token) throw new AuthExpiredError('গুগল ড্রাইভ অ্যাক্সেস করতে অনুগ্রহ করে সাইন-ইন করুন।');

  const query = encodeURIComponent("name contains 'doc_khata_backup' and trashed = false");
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,modifiedTime,size)&orderBy=modifiedTime desc`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!response.ok) {
    await handleAuthError(response);
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || 'গুগল ড্রাইভ ফাইল লোড করতে ব্যর্থ হয়েছে');
  }

  const data = await response.json();
  return data.files || [];
};

export const saveBackupToDrive = async (
  fileName: string,
  backupData: unknown
): Promise<{ id: string; name: string }> => {
  const token = await getAccessToken();
  if (!token) throw new AuthExpiredError('গুগল ড্রাইভে সেভ করতে প্রথমে সাইন-ইন করুন।');

  const boundary = '-------DocKhataBoundary' + Math.random().toString(36).substring(2);
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const metadata = {
    name: fileName.endsWith('.json') ? fileName : `${fileName}.json`,
    mimeType: 'application/json',
    description: 'DocKhata & Stock Ledger Backup'
  };

  const multipartRequestBody =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: application/json\r\n\r\n' +
    JSON.stringify(backupData, null, 2) +
    closeDelimiter;

  const response = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`
    },
    body: multipartRequestBody
  });

  if (!response.ok) {
    await handleAuthError(response);
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || 'গুগল ড্রাইভে ফাইল আপলোড ব্যর্থ হয়েছে');
  }

  return response.json();
};

export const restoreBackupFromDrive = async (fileId: string): Promise<any> => {
  const token = await getAccessToken();
  if (!token) throw new AuthExpiredError('গুগল ড্রাইভ থেকে রিস্টোর করতে সাইন-ইন আবশ্যক।');

  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!response.ok) {
    await handleAuthError(response);
    throw new Error('গুগল ড্রাইভ থেকে ব্যাকআপ ফাইল ডাউনলোড ব্যর্থ হয়েছে');
  }

  return response.json();
};

export const deleteBackupFromDrive = async (fileId: string): Promise<void> => {
  const token = await getAccessToken();
  if (!token) throw new AuthExpiredError('গুগল ড্রাইভ থেকে ফাইল ডিলিট করতে সাইন-ইন আবশ্যক।');

  const response = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!response.ok && response.status !== 204) {
    await handleAuthError(response);
    throw new Error('ফাইল ডিলিট করা সম্ভব হয়নি');
  }
};
