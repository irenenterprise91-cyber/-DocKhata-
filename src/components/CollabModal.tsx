import React, { useState, useEffect } from 'react';
import {
  Users,
  Copy,
  Check,
  Send,
  X,
  Sparkles
} from 'lucide-react';
import { RoomCollaborator, RoomChatMessage } from '../types';
import { toBnDigits } from '../utils/constants';

interface CollabModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  onJoinRoom: (newRoomId: string) => void;
  currentUser: RoomCollaborator;
  onUpdateUserName: (name: string) => void;
  collabUsers: RoomCollaborator[];
  collabStatus: 'connected' | 'connecting' | 'disconnected';
  chatMessages: RoomChatMessage[];
  onSendMessage: (text: string) => void;
  useBn: boolean;
  onToast: (msg: string) => void;
}

export const CollabModal: React.FC<CollabModalProps> = ({
  isOpen,
  onClose,
  roomId,
  onJoinRoom,
  currentUser,
  onUpdateUserName,
  collabUsers,
  collabStatus,
  chatMessages,
  onSendMessage,
  useBn,
  onToast
}) => {
  const [inputRoomId, setInputRoomId] = useState(roomId);
  const [nameInput, setNameInput] = useState(currentUser.name);
  const [chatInput, setChatInput] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setInputRoomId(roomId);
  }, [roomId]);

  useEffect(() => {
    setNameInput(currentUser.name);
  }, [currentUser.name]);

  const d = (v: string | number) => (useBn ? toBnDigits(v) : String(v));

  const handleCopyLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(roomId)}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      onToast(useBn ? 'রুমের লিংক কপি হয়েছে ✓' : 'Room link copied ✓');
    });
  };

  const handleCreatePrivateRoom = () => {
    const randomRoom = 'team-' + Math.random().toString(36).substring(2, 7);
    setInputRoomId(randomRoom);
    onJoinRoom(randomRoom);
    onToast(useBn ? `নতুন রুম "${randomRoom}" তৈরি ও সংযুক্ত হয়েছে ✓` : `Created & joined "${randomRoom}"`);
  };

  const handleRoomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputRoomId.trim()) return;
    onJoinRoom(inputRoomId.trim());
    onToast(useBn ? `রুম "${inputRoomId.trim()}" এ প্রবেশ করেছেন` : `Joined room "${inputRoomId.trim()}"`);
  };

  const handleNameSave = () => {
    if (!nameInput.trim() || nameInput.trim() === currentUser.name) return;
    onUpdateUserName(nameInput.trim());
    onToast(useBn ? 'নাম পরিবর্তিত হয়েছে ✓' : 'Name updated ✓');
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendMessage(chatInput.trim());
    setChatInput('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700 animate-in fade-in zoom-in-95 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <span>{useBn ? 'রিয়েল-টাইম লাইভ কোলাবরেশন' : 'Live Real-Time Collaboration'}</span>
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    collabStatus === 'connected'
                      ? 'bg-emerald-500 animate-pulse'
                      : collabStatus === 'connecting'
                      ? 'bg-amber-500 animate-pulse'
                      : 'bg-rose-500'
                  }`}
                  title={collabStatus}
                />
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {useBn
                  ? 'অন্যান্য ব্রাঞ্চ বা কর্মীদের সাথে একসাথে লাইভ ডকুমেন্ট সম্পাদনা করুন'
                  : 'Collaborate live with your team in real time'}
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
        <div className="py-4 space-y-4 overflow-y-auto flex-1 text-xs">
          {/* Room Selector & Invite Bar */}
          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>{useBn ? 'কোলাবরেশন রুম আইডি:' : 'Active Collaboration Room:'}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCreatePrivateRoom}
                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{useBn ? 'নতুন রুম' : 'New Room'}</span>
                </button>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-800">
                  {collabStatus === 'connected' ? (useBn ? 'লাইভ সংযুক্ত' : 'LIVE') : collabStatus}
                </span>
              </div>
            </div>

            <form onSubmit={handleRoomSubmit} className="flex flex-wrap gap-2">
              <input
                type="text"
                value={inputRoomId}
                onChange={(e) => setInputRoomId(e.target.value)}
                placeholder="room-name..."
                className="flex-1 min-w-[120px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono text-xs focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
              >
                {useBn ? 'প্রবেশ করুন' : 'Join'}
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                title="রুম লিংক কপি করুন"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{useBn ? 'কপি লিংক' : 'Copy Link'}</span>
              </button>
            </form>
          </div>

          {/* User profile identifier */}
          <div className="p-3 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="font-bold text-slate-700 dark:text-slate-300">
              {useBn ? 'আপনার প্রোফাইল নাম ও রঙ:' : 'Your Profile Name:'}
            </div>
            <div className="flex gap-2 items-center">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-white font-bold shrink-0 text-xs shadow-xs"
                style={{ backgroundColor: currentUser.color }}
              >
                {currentUser.name[0] || 'U'}
              </div>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onBlur={handleNameSave}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleNameSave();
                  }
                }}
                placeholder={useBn ? 'আপনার নাম লিখুন...' : 'Your name...'}
                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={handleNameSave}
                className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 font-semibold cursor-pointer"
              >
                {useBn ? 'সেভ' : 'Save'}
              </button>
            </div>
          </div>

          {/* Active Collaborators list */}
          <div className="space-y-2">
            <div className="font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>{useBn ? 'বর্তমানে রুমে সক্রিয় সদস্যগণ:' : 'Active Collaborators:'}</span>
              <span className="text-slate-500 dark:text-slate-400">{d(collabUsers.length)} {useBn ? 'জন' : 'online'}</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {collabUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xs"
                >
                  <div
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: user.color }}
                  />
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {user.name} {user.id === currentUser.id ? (useBn ? '(আপনি)' : '(You)') : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Real-time Collaboration Live Chat/Notes */}
          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
            <div className="font-bold text-slate-700 dark:text-slate-300">
              {useBn ? 'টিম লাইভ চ্যাট ও বার্তা:' : 'Team Live Chat:'}
            </div>

            <div className="h-36 overflow-y-auto bg-slate-50 dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 space-y-1.5 text-[11px]">
              {chatMessages.length === 0 ? (
                <div className="text-center text-slate-400 py-8">
                  {useBn ? 'কোনো মেসেজ নেই। সহকর্মীদের সাথে কথা বলুন!' : 'No messages yet.'}
                </div>
              ) : (
                chatMessages.map((msg, idx) => (
                  <div key={idx} className="leading-tight">
                    <span className="font-bold mr-1" style={{ color: msg.color }}>
                      {msg.senderName}:
                    </span>
                    <span className="text-slate-800 dark:text-slate-200">{msg.text}</span>
                    <span className="text-[9px] text-slate-400 ml-1.5">{d(msg.time)}</span>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleSendChat} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={useBn ? 'মেসেজ লিখুন...' : 'Type a message...'}
                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                className="p-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
