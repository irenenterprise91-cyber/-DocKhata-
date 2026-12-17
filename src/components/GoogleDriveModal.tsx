import React, { useState, useEffect } from 'react';
import {
  Cloud,
  CheckCircle,
  AlertCircle,
  Download,
  Trash2,
  RefreshCw,
  LogOut,
  X,
  FileText
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  googleSignIn,
  logoutGoogle,
  getAccessToken
} from '../services/firebaseAuth';
import {
  listDriveBackups,
  saveBackupToDrive,
  restoreBackupFromDrive,
  deleteBackupFromDrive,
  DriveBackupFile,
  AuthExpiredError
} from '../services/googleDrive';
import { toBnDigits } from '../utils/constants';

interface GoogleDriveModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onUserChange: (user: User | null) => void;
  currentAppData: unknown;
  onRestoreData: (data: any) => void;
  useBn: boolean;
  onToast: (msg: string) => void;
}

export const GoogleDriveModal: React.FC<GoogleDriveModalProps> = ({
  isOpen,
  onClose,
  user,
  onUserChange,
  currentAppData,
  onRestoreData,
  useBn,
  onToast
}) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [driveFiles, setDriveFiles] = useState<DriveBackupFile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    type: 'restore' | 'delete';
    fileId: string;
    fileName: string;
  } | null>(null);

  const d = (v: string | number) => (useBn ? toBnDigits(v) : String(v));

  useEffect(() => {
    if (isOpen && user) {
      loadFiles();
    }
  }, [isOpen, user]);

  const handleApiError = (err: any, fallbackMsg: string) => {
    console.error(err);
    if (err instanceof AuthExpiredError || err?.name === 'AuthExpiredError') {
      onUserChange(null);
      setDriveFiles([]);
      setConfirmModal(null);
    }
    setError(err?.message || fallbackMsg);
  };

  const loadFiles = async () => {
    try {
      setLoading(true);
      setError(null);
      const files = await listDriveBackups();
      setDriveFiles(files);
    } catch (err: any) {
      handleApiError(err, 'গুগল ড্রাইভ ফাইল তালিকা লোড করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await googleSignIn();
      if (res?.user) {
        onUserChange(res.user);
        onToast(useBn ? 'গুগল অ্যাকাউন্টে সাইন-ইন সফল হয়েছে ✓' : 'Google sign-in successful ✓');
        const files = await listDriveBackups();
        setDriveFiles(files);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'সাইন-ইন সম্পন্ন করা যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutGoogle();
      onUserChange(null);
      setDriveFiles([]);
      onToast(useBn ? 'সাইন-আউট সম্পন্ন হয়েছে' : 'Signed out');
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleBackupNow = async () => {
    try {
      setLoading(true);
      setError(null);
      const timeStr = new Date().toISOString().slice(0, 16).replace('T', '_').replace(':', '-');
      const fileName = `doc_khata_backup_${timeStr}`;
      await saveBackupToDrive(fileName, currentAppData);
      onToast(useBn ? 'গুগল ড্রাইভে ব্যাকআপ সংরক্ষিত হয়েছে ✓' : 'Backup saved to Google Drive ✓');
      await loadFiles();
    } catch (err: any) {
      handleApiError(err, 'গুগল ড্রাইভে ব্যাকআপ সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmModal) return;
    try {
      setLoading(true);
      setError(null);
      if (confirmModal.type === 'restore') {
        const restored = await restoreBackupFromDrive(confirmModal.fileId);
        if (!restored || (!restored.stockStore && !restored.customDocuments && !restored.products)) {
          throw new Error(useBn ? 'ব্যাকআপ ফাইলটি সঠিক ফরম্যাটে নেই।' : 'Invalid backup file format.');
        }
        onRestoreData(restored);
        onToast(useBn ? 'গুগল ড্রাইভ থেকে ডেটা সফলভাবে রিস্টোর হয়েছে ✓' : 'Restored from Google Drive ✓');
        setConfirmModal(null);
        onClose();
      } else if (confirmModal.type === 'delete') {
        await deleteBackupFromDrive(confirmModal.fileId);
        onToast(useBn ? 'ব্যাকআপ ফাইল মুছে ফেলা হয়েছে' : 'Backup file deleted');
        setConfirmModal(null);
        await loadFiles();
      }
    } catch (err: any) {
      handleApiError(err, 'অপারেশন সম্পন্ন করতে ত্রুটি হয়েছে।');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 animate-in fade-in zoom-in-95 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-lg">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                {useBn ? 'গুগল ড্রাইভ ক্লাউড ব্যাকআপ' : 'Google Drive Cloud Backup'}
              </h3>
              <p className="text-xs text-slate-500">
                {useBn ? 'আপনার সমস্ত হিসাব ও ডকুমেন্টের নিরাপদ ক্লাউড ব্যাকআপ' : 'Secure cloud backup & restore'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="py-4 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {!user ? (
            /* Sign in card */
            <div className="text-center py-6 px-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 space-y-4">
              <div className="w-12 h-12 bg-white dark:bg-slate-800 rounded-full shadow-xs flex items-center justify-center mx-auto border border-slate-200 dark:border-slate-700">
                <Cloud className="w-6 h-6 text-blue-600" />
              </div>
              <div className="max-w-xs mx-auto text-xs text-slate-600 dark:text-slate-300">
                {useBn
                  ? 'গুগল ড্রাইভে সরাসরি ব্যাকআপ রাখতে আপনার গুগল অ্যাকাউন্ট দিয়ে সাইন-ইন করুন।'
                  : 'Sign in with your Google account to enable direct Google Drive sync.'}
              </div>

              {/* Official Google Sign-in Button */}
              <button
                type="button"
                onClick={handleSignIn}
                disabled={loading}
                className="inline-flex items-center justify-center gap-3 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs py-2.5 px-4 rounded-lg border border-slate-300 shadow-xs transition duration-150 cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 48 48">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                </svg>
                <span>{loading ? (useBn ? 'লোড হচ্ছে...' : 'Signing in...') : (useBn ? 'গুগল দিয়ে সাইন-ইন করুন' : 'Sign in with Google')}</span>
              </button>
            </div>
          ) : (
            /* Signed in dashboard */
            <div className="space-y-4">
              {/* User profile card */}
              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 text-xs">
                <div className="flex items-center gap-2.5">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Google User'}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full border border-slate-300"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center">
                      {user.displayName?.[0] || 'U'}
                    </div>
                  )}
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white leading-tight">
                      {user.displayName || 'Google User'}
                    </div>
                    <div className="text-[11px] text-slate-500 leading-tight">
                      {user.email}
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 text-slate-500 hover:text-rose-600 p-1 cursor-pointer"
                  title="সাইন-আউট"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>

              {/* Backup Trigger Action */}
              <div className="flex items-center justify-between gap-3 p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800">
                <div>
                  <div className="font-bold text-xs text-emerald-900 dark:text-emerald-200">
                    {useBn ? 'নতুন ক্লাউড ব্যাকআপ রাখুন' : 'Create New Cloud Backup'}
                  </div>
                  <div className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
                    {useBn ? 'বর্তমান সকল স্টক হিসাব ও ডিজাইন ড্রাইভ ফোল্ডারে সেভ হবে' : 'Saves current state to Drive'}
                  </div>
                </div>

                <button
                  onClick={handleBackupNow}
                  disabled={loading}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-xs cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {loading ? '...' : (useBn ? 'ব্যাকআপ নিন ☁' : 'Backup Now')}
                </button>
              </div>

              {/* Cloud Files List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300">
                  <span>{useBn ? 'ড্রাইভে সংরক্ষিত ব্যাকআপ তালিকা:' : 'Backups in Google Drive:'}</span>
                  <button
                    onClick={loadFiles}
                    disabled={loading}
                    className="flex items-center gap-1 text-emerald-600 hover:text-emerald-700 cursor-pointer font-medium"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                    <span>{useBn ? 'রিফ্রেশ' : 'Refresh'}</span>
                  </button>
                </div>

                {driveFiles.length === 0 ? (
                  <div className="text-center py-6 text-xs text-slate-500 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                    {useBn ? 'কোনো পূর্ববর্তী ক্লাউড ব্যাকআপ পাওয়া যায়নি।' : 'No backups found in Drive yet.'}
                  </div>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {driveFiles.map((f) => (
                      <div
                        key={f.id}
                        className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs hover:border-slate-300 transition"
                      >
                        <div className="flex items-center gap-2 overflow-hidden">
                          <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                          <div className="truncate">
                            <div className="font-semibold text-slate-900 dark:text-white truncate">
                              {f.name}
                            </div>
                            <div className="text-[10px] text-slate-400 tabular-nums">
                              {d(new Date(f.modifiedTime).toLocaleString())}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 ml-2">
                          <button
                            onClick={() =>
                              setConfirmModal({
                                type: 'restore',
                                fileId: f.id,
                                fileName: f.name
                              })
                            }
                            className="px-2.5 py-1 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-bold text-[11px] hover:bg-blue-100 cursor-pointer"
                            title="এই ব্যাকআপটি রিস্টোর করুন"
                          >
                            {useBn ? 'রিস্টোর' : 'Restore'}
                          </button>

                          <button
                            onClick={() =>
                              setConfirmModal({
                                type: 'delete',
                                fileId: f.id,
                                fileName: f.name
                              })
                            }
                            className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            title="ফাইল মুছুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Mandatory User Confirmation Dialog for Destructive Operations (Restore / Delete) */}
        {confirmModal && (
          <div className="fixed inset-0 z-60 bg-black/60 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-800 rounded-xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="font-bold text-sm text-slate-900 dark:text-white">
                {confirmModal.type === 'restore'
                  ? (useBn ? '⚠ ডেটা রিস্টোর নিশ্চিতকরণ' : '⚠ Confirm Data Restore')
                  : (useBn ? '⚠ ব্যাকআপ ফাইল মুছে ফেলা' : '⚠ Delete Backup File')}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {confirmModal.type === 'restore'
                  ? (useBn
                      ? `"${confirmModal.fileName}" থেকে ডেটা রিস্টোর করলে বর্তমান অসংরক্ষিত তথ্য প্রতিস্থাপিত হবে। আপনি কি নিশ্চিত?`
                      : `Restoring from "${confirmModal.fileName}" will overwrite your current active records. Do you wish to continue?`)
                  : (useBn
                      ? `গুগল ড্রাইভ থেকে "${confirmModal.fileName}" ফাইলটি চিরতরে মুছে ফেলা হবে। এটি আর পুনরুদ্ধার করা যাবে না।`
                      : `Are you sure you want to delete "${confirmModal.fileName}" from Google Drive? This action cannot be undone.`)}
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setConfirmModal(null)}
                  className="px-3 py-1.5 text-xs rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  {useBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  onClick={handleConfirmAction}
                  className={`px-3 py-1.5 text-xs rounded-lg font-bold text-white cursor-pointer ${
                    confirmModal.type === 'restore'
                      ? 'bg-blue-600 hover:bg-blue-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {confirmModal.type === 'restore'
                    ? (useBn ? 'হ্যাঁ, রিস্টোর করুন' : 'Confirm Restore')
                    : (useBn ? 'হ্যাঁ, মুছে ফেলুন' : 'Confirm Delete')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
