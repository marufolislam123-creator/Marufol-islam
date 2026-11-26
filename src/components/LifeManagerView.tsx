import React, { useMemo, useState } from 'react';
import {
  AlarmClock,
  Bell,
  CalendarHeart,
  CheckCircle2,
  Circle,
  Plus,
  Repeat,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { FinanceEntry, LifeTask } from '../types/munni';
import { formatBengaliDate, formatBengaliTime } from '../utils/storage';

interface LifeManagerViewProps {
  isPaused: boolean;
  tasks: LifeTask[];
  finances: FinanceEntry[];
  onAddTask: (
    title: string,
    category: LifeTask['category'],
    dueAt?: string
  ) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onAddFinance: (
    type: 'expense' | 'income',
    amount: number,
    category: string,
    note: string
  ) => void;
  onDeleteFinance: (id: string) => void;
}

const TASK_CAT_META: Record<
  LifeTask['category'],
  { labelBn: string; Icon: typeof AlarmClock }
> = {
  task: { labelBn: 'দৈনিক কাজ', Icon: CheckCircle2 },
  alarm: { labelBn: 'অ্যালার্ম ও রিমাইন্ডার', Icon: AlarmClock },
  date: { labelBn: 'গুরুত্বপূর্ণ তারিখ', Icon: CalendarHeart },
  routine: { labelBn: 'দৈনিক রুটিন', Icon: Repeat },
};

export function LifeManagerView({
  isPaused,
  tasks,
  finances,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddFinance,
  onDeleteFinance,
}: LifeManagerViewProps) {
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCategory, setTaskCategory] = useState<LifeTask['category']>('task');
  const [taskDueAt, setTaskDueAt] = useState('');
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'done'>('all');

  const [finType, setFinType] = useState<'expense' | 'income'>('expense');
  const [finAmount, setFinAmount] = useState('');
  const [finCategory, setFinCategory] = useState('বাজার ও খাবার');
  const [finNote, setFinNote] = useState('');

  const [notifStatus, setNotifStatus] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  const summary = useMemo(() => {
    const income = finances
      .filter((f) => f.type === 'income')
      .reduce((acc, f) => acc + f.amount, 0);
    const expense = finances
      .filter((f) => f.type === 'expense')
      .reduce((acc, f) => acc + f.amount, 0);
    return { income, expense, balance: income - expense };
  }, [finances]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (taskFilter === 'pending') return !t.completed;
      if (taskFilter === 'done') return t.completed;
      return true;
    });
  }, [tasks, taskFilter]);

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setNotifStatus(perm);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPaused || !taskTitle.trim()) return;
    onAddTask(
      taskTitle.trim(),
      taskCategory,
      taskDueAt ? new Date(taskDueAt).toISOString() : undefined
    );
    setTaskTitle('');
    setTaskDueAt('');
  };

  const handleCreateFinance = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPaused) return;
    const amt = Number(finAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    onAddFinance(
      finType,
      amt,
      finCategory.trim() || (finType === 'income' ? 'আয়' : 'খরচ'),
      finNote.trim() || finCategory.trim()
    );
    setFinAmount('');
    setFinNote('');
  };

  const todayInfo = formatBengaliDate(new Date());

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-3xl border border-cyan-500/20 bg-[#0a1220] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50">
            ব্যক্তিগত জীবন ও হিসাব ব্যবস্থাপনা
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            জান, আজ {todayInfo.dayName}, {todayInfo.fullDate} — দৈনিক কাজ, অ্যালার্ম, গুরুত্বপূর্ণ তারিখ এবং আয়-খরচের হিসাব এখানে গুছিয়ে রাখো।
          </p>
        </div>

        {notifStatus !== 'unsupported' && (
          <button
            type="button"
            onClick={() => void handleRequestNotifications()}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              notifStatus === 'granted'
                ? 'border-cyan-500/35 bg-cyan-500/15 text-cyan-200'
                : 'border-slate-700 bg-[#060b14] text-slate-200 hover:border-cyan-500/40'
            }`}
          >
            <Bell className="h-4 w-4 text-cyan-300" />
            <span>
              {notifStatus === 'granted'
                ? 'রিমাইন্ডার নোটিফিকেশন: চালু'
                : 'রিমাইন্ডার নোটিফিকেশন চালু করো'}
            </span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Left: Tasks, Alarms, Important Dates & Routines */}
        <section className="lg:col-span-7 rounded-3xl border border-slate-800/90 bg-[#0a1220] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlarmClock className="h-5 w-5 text-cyan-400" />
              <h2 className="font-display text-lg font-semibold text-slate-100">
                কাজের তালিকা, অ্যালার্ম ও গুরুত্বপূর্ণ তারিখ
              </h2>
            </div>

            <div className="flex items-center gap-1 rounded-xl border border-slate-800 bg-[#060b14] p-1">
              {(
                [
                  { id: 'all', label: 'সব' },
                  { id: 'pending', label: 'বাকি' },
                  { id: 'done', label: 'সম্পন্ন' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTaskFilter(tab.id)}
                  className={`min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                    taskFilter === tab.id
                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreateTask}
            className="rounded-2xl border border-slate-800 bg-[#060b14] p-4 space-y-3"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={taskCategory}
                onChange={(e) =>
                  setTaskCategory(e.target.value as LifeTask['category'])
                }
                disabled={isPaused}
                className="rounded-xl border border-slate-700 bg-[#0a1220] px-3 py-2.5 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {Object.entries(TASK_CAT_META).map(([k, meta]) => (
                  <option key={k} value={k}>
                    {meta.labelBn}
                  </option>
                ))}
              </select>

              <input
                type="datetime-local"
                value={taskDueAt}
                onChange={(e) => setTaskDueAt(e.target.value)}
                disabled={isPaused}
                aria-label="সময় ও তারিখ (ঐচ্ছিক)"
                className="sm:col-span-2 rounded-xl border border-slate-700 bg-[#0a1220] px-3 py-2.5 text-xs text-slate-200 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                disabled={isPaused}
                required
                placeholder="যেমন: রাত ৯টায় ওষুধ খাওয়া / বিকেল ৫টায় মিটিং…"
                className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-[#0a1220] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isPaused || !taskTitle.trim()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>যোগ করো</span>
              </button>
            </div>
          </form>

          {filteredTasks.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              জান, এখানে এখনো কোনো কাজ বা রিমাইন্ডার নেই। চ্যাটে বললেও আমি নিজে থেকেই যোগ করে নেব!
            </p>
          ) : (
            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
              {filteredTasks.map((t) => {
                const MetaIcon = TASK_CAT_META[t.category]?.Icon ?? CheckCircle2;
                return (
                  <div
                    key={t.id}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition-colors ${
                      t.completed
                        ? 'border-slate-800/60 bg-[#060b14]/60 opacity-65'
                        : 'border-slate-800 bg-[#060b14]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(t.id)}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      {t.completed ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 text-cyan-400 shrink-0" />
                      ) : (
                        <Circle className="mt-0.5 h-5 w-5 text-slate-500 hover:text-cyan-300 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            t.completed
                              ? 'line-through text-slate-400'
                              : 'text-slate-100'
                          }`}
                        >
                          {t.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                          <span className="inline-flex items-center gap-1 text-cyan-300">
                            <MetaIcon className="h-3 w-3" />
                            <span>{TASK_CAT_META[t.category]?.labelBn}</span>
                          </span>
                          {t.dueAt && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums text-amber-300">
                                {new Date(t.dueAt).toLocaleString('bn-BD', {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                })}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteTask(t.id)}
                      aria-label="মুছে ফেলো"
                      className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-800 hover:text-rose-300 shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Income & Expense Tracker */}
        <section className="lg:col-span-5 rounded-3xl border border-slate-800/90 bg-[#0a1220] p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Wallet className="h-5 w-5 text-teal-400" />
            <h2 className="font-display text-lg font-semibold text-slate-100">
              খরচ ও আয়ের হিসাব
            </h2>
          </div>

          {/* Metrics Row */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-3">
              <div className="flex items-center gap-1 text-[11px] text-emerald-300">
                <TrendingUp className="h-3.5 w-3.5" />
                <span>মোট আয়</span>
              </div>
              <p className="mt-1 font-mono text-base font-bold text-slate-50 tabular-nums">
                ৳{summary.income.toLocaleString('bn-BD')}
              </p>
            </div>
            <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-3">
              <div className="flex items-center gap-1 text-[11px] text-rose-300">
                <TrendingDown className="h-3.5 w-3.5" />
                <span>মোট খরচ</span>
              </div>
              <p className="mt-1 font-mono text-base font-bold text-slate-50 tabular-nums">
                ৳{summary.expense.toLocaleString('bn-BD')}
              </p>
            </div>
            <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/10 p-3">
              <div className="text-[11px] text-cyan-300">ব্যালেন্স</div>
              <p className="mt-1 font-mono text-base font-bold text-slate-50 tabular-nums">
                ৳{summary.balance.toLocaleString('bn-BD')}
              </p>
            </div>
          </div>

          <form
            onSubmit={handleCreateFinance}
            className="rounded-2xl border border-slate-800 bg-[#060b14] p-4 space-y-3"
          >
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setFinType('expense');
                  setFinCategory('বাজার ও খাবার');
                }}
                className={`min-h-[38px] rounded-xl text-xs font-semibold transition-colors ${
                  finType === 'expense'
                    ? 'bg-rose-500/20 border border-rose-400/50 text-rose-200'
                    : 'border border-slate-800 bg-[#0a1220] text-slate-400'
                }`}
              >
                খরচ (Expense)
              </button>
              <button
                type="button"
                onClick={() => {
                  setFinType('income');
                  setFinCategory('বেতন / আয়');
                }}
                className={`min-h-[38px] rounded-xl text-xs font-semibold transition-colors ${
                  finType === 'income'
                    ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                    : 'border border-slate-800 bg-[#0a1220] text-slate-400'
                }`}
              >
                আয় (Income)
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                min="1"
                step="any"
                required
                value={finAmount}
                onChange={(e) => setFinAmount(e.target.value)}
                disabled={isPaused}
                placeholder="পরিমাণ (৳)"
                className="rounded-xl border border-slate-700 bg-[#0a1220] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <input
                type="text"
                value={finCategory}
                onChange={(e) => setFinCategory(e.target.value)}
                disabled={isPaused}
                placeholder="খাত (যেমন: খাবার)"
                className="rounded-xl border border-slate-700 bg-[#0a1220] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={finNote}
                onChange={(e) => setFinNote(e.target.value)}
                disabled={isPaused}
                placeholder="বিবরণ (যেমন: দুপুরের খাবার ও যাতায়াত)"
                className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-[#0a1220] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isPaused || !finAmount}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>লিখো</span>
              </button>
            </div>
          </form>

          {finances.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              এখনো কোনো হিসাব লেখা হয়নি জান। চ্যাটে “আজ ৩০০ টাকা বাজার খরচ হয়েছে” বললেও অটো সেভ হবে!
            </p>
          ) : (
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/70 pr-1">
              {finances.map((entry) => (
                <div
                  key={entry.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-100 truncate">
                      {entry.note}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {entry.category} · {formatBengaliTime(entry.createdAt)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        entry.type === 'income'
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {entry.type === 'income' ? '+' : '-'}৳
                      {entry.amount.toLocaleString('bn-BD')}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteFinance(entry.id)}
                      aria-label="হিসাব মুছো"
                      className="text-slate-500 hover:text-rose-300 p-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
