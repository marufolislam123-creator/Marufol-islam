import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Edit3,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MemoryCategory, MemoryItem } from '../types/munni';
import { CATEGORY_META, formatBengaliTime } from '../utils/storage';

interface MemoriesViewProps {
  memories: MemoryItem[];
  isPaused: boolean;
  onAddMemory: (category: MemoryCategory, key: string, content: string) => void;
  onUpdateMemory: (
    id: string,
    updates: { category: MemoryCategory; key: string; content: string }
  ) => void;
  onDeleteMemory: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (rawJson: string, mode: 'merge' | 'replace') => string;
  onExportEncrypted: (passphrase: string) => Promise<void>;
  onImportEncrypted: (
    rawText: string,
    passphrase: string,
    mode: 'merge' | 'replace'
  ) => Promise<string>;
}

const FILTER_TABS: Array<{ id: 'all' | MemoryCategory; label: string }> = [
  { id: 'all', label: 'সব' },
  { id: 'preference', label: 'পছন্দ' },
  { id: 'fact', label: 'তথ্য' },
  { id: 'routine', label: 'রুটিন' },
  { id: 'plan', label: 'পরিকল্পনা' },
  { id: 'note', label: 'নোট' },
];

export function MemoriesView({
  memories,
  isPaused,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  onExportJson,
  onImportJson,
  onExportEncrypted,
  onImportEncrypted,
}: MemoriesViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | MemoryCategory>('all');
  const [showAddForm, setShowAddForm] = useState(false);

  const [newCategory, setNewCategory] = useState<MemoryCategory>('fact');
  const [newKey, setNewKey] = useState('');
  const [newContent, setNewContent] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCategory, setEditCategory] = useState<MemoryCategory>('fact');
  const [editKey, setEditKey] = useState('');
  const [editContent, setEditContent] = useState('');

  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [showEncryptBox, setShowEncryptBox] = useState(false);
  const [vaultPassphrase, setVaultPassphrase] = useState('');
  const [pendingEncryptedRaw, setPendingEncryptedRaw] = useState<string | null>(
    null
  );
  const [statusMsg, setStatusMsg] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const encryptedFileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return memories.filter((item) => {
      if (filter !== 'all' && item.category !== filter) return false;
      if (!q) return true;
      return (
        item.key.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q)
      );
    });
  }, [memories, filter, search]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPaused || !newKey.trim() || !newContent.trim()) return;
    onAddMemory(newCategory, newKey.trim(), newContent.trim());
    setNewKey('');
    setNewContent('');
    setShowAddForm(false);
    setStatusMsg({
      type: 'ok',
      text: 'জান, নতুন স্মৃতি স্থায়ীভাবে সংরক্ষণ করা হয়েছে।',
    });
  };

  const startEdit = (item: MemoryItem) => {
    setEditingId(item.id);
    setEditCategory(item.category);
    setEditKey(item.key);
    setEditContent(item.content);
  };

  const handleSaveEdit = (id: string) => {
    if (!editKey.trim() || !editContent.trim()) return;
    onUpdateMemory(id, {
      category: editCategory,
      key: editKey.trim(),
      content: editContent.trim(),
    });
    setEditingId(null);
    setStatusMsg({
      type: 'ok',
      text: 'জান, স্মৃতির তথ্য সংশোধন করা হয়েছে।',
    });
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const message = onImportJson(String(reader.result ?? ''), importMode);
        setStatusMsg({ type: 'ok', text: message });
      } catch (err: unknown) {
        setStatusMsg({
          type: 'err',
          text:
            err instanceof Error
              ? err.message
              : 'JSON ফাইল পড়া যায়নি। সঠিক ব্যাকআপ ফাইল দাও জান।',
        });
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleEncryptedFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPendingEncryptedRaw(String(reader.result ?? ''));
      setShowEncryptBox(true);
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const handleEncryptedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vaultPassphrase.trim()) return;
    try {
      if (pendingEncryptedRaw) {
        const msg = await onImportEncrypted(
          pendingEncryptedRaw,
          vaultPassphrase,
          importMode
        );
        setPendingEncryptedRaw(null);
        setVaultPassphrase('');
        setShowEncryptBox(false);
        setStatusMsg({ type: 'ok', text: msg });
      } else {
        await onExportEncrypted(vaultPassphrase);
        setVaultPassphrase('');
        setShowEncryptBox(false);
        setStatusMsg({
          type: 'ok',
          text: 'জান, AES-256-GCM এনক্রিপ্টেড ভল্ট ব্যাকআপ ডাউনলোড হয়েছে।',
        });
      }
    } catch (err: unknown) {
      setStatusMsg({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'এনক্রিপ্টেড ভল্ট প্রক্রিয়ায় সমস্যা হয়েছে জান।',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Export / Import Backup Controls */}
      <div className="flex flex-col gap-4 rounded-3xl border border-cyan-500/20 bg-[#0a1220] p-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            স্থায়ী স্মৃতি ভল্ট
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            জান, এখানে থাকা সব তথ্য ব্রাউজারে স্থায়ীভাবে সেভ থাকে। ভুল কিছু থাকলে সংশোধন বা ডিলিট করতে পারো, এবং সাধারণ JSON বা AES-256 এনক্রিপ্টেড ব্যাকআপ নিতে পারো।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            disabled={isPaused}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>নতুন স্মৃতি</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onExportJson();
              setStatusMsg({
                type: 'ok',
                text: 'জান, স্মৃতির JSON ব্যাকআপ ডাউনলোড হয়েছে।',
              });
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700 bg-[#060b14] px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-200 hover:border-cyan-500/40 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4 text-cyan-300" />
            <span>JSON ব্যাকআপ</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPendingEncryptedRaw(null);
              setShowEncryptBox((prev) => !prev);
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-teal-500/35 bg-teal-500/10 px-3.5 py-2 text-xs sm:text-sm font-medium text-teal-200 hover:bg-teal-500/20 whitespace-nowrap shrink-0"
          >
            <Lock className="h-4 w-4" />
            <span>এনক্রিপ্টেড ভল্ট</span>
          </button>

          <div className="flex items-center rounded-xl border border-slate-700 bg-[#060b14] p-1">
            <select
              aria-label="ইমপোর্ট মোড"
              value={importMode}
              onChange={(e) =>
                setImportMode(e.target.value === 'replace' ? 'replace' : 'merge')
              }
              className="bg-transparent px-2 py-1.5 text-xs text-slate-300 focus:outline-none"
            >
              <option value="merge" className="bg-[#0a1220]">
                যোগ করো (Merge)
              </option>
              <option value="replace" className="bg-[#0a1220]">
                প্রতিস্থাপন (Replace)
              </option>
            </select>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>রিস্টোর JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileImport}
              className="hidden"
            />
          </div>
        </div>
      </div>

      {/* AES-256-GCM Encrypted Vault Panel */}
      {showEncryptBox && (
        <form
          onSubmit={handleEncryptedSubmit}
          className="rounded-3xl border border-teal-500/30 bg-[#081520] p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-teal-300" />
              <h2 className="font-display text-base font-semibold text-slate-100">
                {pendingEncryptedRaw
                  ? 'এনক্রিপ্টেড ভল্ট আনলক ও রিস্টোর'
                  : 'AES-256-GCM এনক্রিপ্টেড ব্যাকআপ ও রিস্টোর'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowEncryptBox(false);
                setPendingEncryptedRaw(null);
              }}
              className="text-slate-400 hover:text-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="text-xs text-slate-400">
            {pendingEncryptedRaw
              ? 'ফাইলটি ডিক্রিপ্ট করতে তোমার গোপন পাসওয়ার্ডটি দাও জান।'
              : 'তোমার স্মৃতি, দৈনন্দিন কাজ ও আয়-খরচের হিসাব AES-256 পাসওয়ার্ড দিয়ে এনক্রিপ্ট করে সংরক্ষণ বা রিস্টোর করো।'}
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="password"
              value={vaultPassphrase}
              onChange={(e) => setVaultPassphrase(e.target.value)}
              placeholder="গোপন পাসওয়ার্ড লিখো…"
              required
              className="min-w-[220px] flex-1 rounded-xl border border-slate-700 bg-[#060b14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-400 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-teal-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-300 whitespace-nowrap shrink-0"
            >
              <Lock className="h-4 w-4" />
              <span>
                {pendingEncryptedRaw
                  ? 'ডিক্রিপ্ট ও রিস্টোর করো'
                  : 'এনক্রিপ্টেড ব্যাকআপ নামাও'}
              </span>
            </button>
            {!pendingEncryptedRaw && (
              <button
                type="button"
                onClick={() => encryptedFileInputRef.current?.click()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-700 bg-[#060b14] px-4 py-2 text-xs font-medium text-slate-200 hover:border-teal-400/50 whitespace-nowrap shrink-0"
              >
                <Upload className="h-4 w-4" />
                <span>এনক্রিপ্টেড ফাইল রিস্টোর</span>
              </button>
            )}
            <input
              ref={encryptedFileInputRef}
              type="file"
              accept=".json"
              onChange={handleEncryptedFilePick}
              className="hidden"
            />
          </div>
        </form>
      )}

      {statusMsg && (
        <div
          className={`flex items-center justify-between gap-4 rounded-2xl border px-4 py-3 text-sm ${
            statusMsg.type === 'ok'
              ? 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
          }`}
        >
          <span>{statusMsg.text}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            aria-label="বার্তা সরাও"
            className="text-slate-400 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Add Memory Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-3xl border border-cyan-500/30 bg-[#0b1526] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-100">
              নতুন স্থায়ী স্মৃতি যোগ করো
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-slate-400 hover:text-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                ক্যাটাগরি
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as MemoryCategory)}
                className="w-full rounded-xl border border-slate-700 bg-[#060b14] px-3 py-2.5 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {Object.entries(CATEGORY_META).map(([cat, meta]) => (
                  <option key={cat} value={cat}>
                    {meta.labelBn} ({meta.labelEn})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                শিরোনাম / বিষয়
              </label>
              <input
                type="text"
                value={newKey}
                onChange={(e) => setNewKey(e.target.value)}
                required
                placeholder="যেমন: প্রিয় খাবার বা অফিসের সময়"
                className="w-full rounded-xl border border-slate-700 bg-[#060b14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              বিস্তারিত তথ্য
            </label>
            <textarea
              rows={3}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              required
              placeholder="যেমন: আমি সকালে চিনি ছাড়া কালো কফি খেতে ভালোবাসি।"
              className="w-full rounded-xl border border-slate-700 bg-[#060b14] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[44px] rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              বাতিল
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400"
            >
              <Check className="h-4 w-4" />
              <span>সেভ করো</span>
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-800 bg-[#0a1220] p-1">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="স্মৃতি খুঁজো জান…"
            className="w-full rounded-xl border border-slate-800 bg-[#0a1220] py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Memories List */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-[#0a1220] p-10 text-center">
          <p className="text-base font-medium text-slate-200">
            জান, এই বিভাগে এখনো কোনো স্মৃতি পাওয়া যায়নি।
          </p>
          <p className="mt-1 text-sm text-slate-400">
            চ্যাটে আমাকে কিছু মনে রাখতে বলো অথবা “নতুন স্মৃতি” বাটনে ট্যাপ করো।
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const isEditing = editingId === item.id;
            const meta = CATEGORY_META[item.category];

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-800/90 bg-[#0a1220] p-5 flex flex-col justify-between gap-3"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <select
                        value={editCategory}
                        onChange={(e) =>
                          setEditCategory(e.target.value as MemoryCategory)
                        }
                        className="rounded-xl border border-slate-700 bg-[#060b14] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                      >
                        {Object.entries(CATEGORY_META).map(([cat, m]) => (
                          <option key={cat} value={cat}>
                            {m.labelBn}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={editKey}
                        onChange={(e) => setEditKey(e.target.value)}
                        className="rounded-xl border border-slate-700 bg-[#060b14] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-[#060b14] px-3 py-2 text-sm text-slate-100 focus:border-cyan-400 focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="min-h-[38px] rounded-xl border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
                      >
                        বাতিল
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(item.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>আপডেট</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-cyan-300">
                            {meta.labelBn}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {item.source === 'auto' ? 'অটো-সেভ' : 'ম্যানুয়াল'}
                          </span>
                        </div>
                        <span className="font-mono tabular-nums text-slate-500">
                          {formatBengaliTime(item.updatedAt)}
                        </span>
                      </div>

                      <h3 className="mt-2 font-display text-base font-semibold text-slate-100">
                        {item.key}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-300">
                        {item.content}
                      </p>
                    </div>

                    <div className="flex items-center justify-end gap-2 border-t border-slate-800/70 pt-3">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-800 bg-[#060b14] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-500/40 hover:text-cyan-200"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>সংশোধন</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteMemory(item.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-800 bg-[#060b14] px-3 py-1.5 text-xs font-medium text-slate-400 hover:border-rose-500/40 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>মুছো</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
