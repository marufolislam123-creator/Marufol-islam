import { FinanceEntry, LifeTask, MemoryItem } from '../types/munni';
import { formatBengaliDate, formatBengaliTime } from './storage';

interface OfflineReplyResult {
  reply: string;
  newMemory?: { category: 'fact' | 'note' | 'plan'; key: string; content: string };
  newTask?: { title: string; category: 'task' | 'alarm' | 'date' | 'routine' };
  newFinance?: { type: 'expense' | 'income'; amount: number; category: string; note: string };
}

function trySafeArithmetic(expr: string): number | null {
  const cleaned = expr.replace(/[^\d+\-*/().\s]/g, '').trim();
  if (!cleaned || !/\d/.test(cleaned) || !/[+\-*/]/.test(cleaned)) {
    return null;
  }
  try {
    const fn = new Function(`"use strict"; return (${cleaned});`);
    const result = fn();
    return typeof result === 'number' && Number.isFinite(result) ? result : null;
  } catch {
    return null;
  }
}

export function generateOfflineReply(
  query: string,
  memories: MemoryItem[],
  tasks: LifeTask[],
  finances: FinanceEntry[]
): OfflineReplyResult {
  const q = query.trim();
  const qLower = q.toLowerCase();

  // 1. Time / Date queries
  if (/(কটা বাজে|সময় কত|আজ কী বার|তারিখ কত|time|date)/i.test(qLower)) {
    const now = new Date();
    const { dayName, fullDate } = formatBengaliDate(now);
    const timeStr = formatBengaliTime(now.toISOString());
    return {
      reply: `জান, এখন সময় ${timeStr}, আর আজ ${dayName}, ${fullDate}। (অফলাইন মোডে স্থানীয় তথ্য থেকে উত্তর দিলাম।)`,
    };
  }

  // 2. Arithmetic / Calculator
  const calc = trySafeArithmetic(q);
  if (calc !== null) {
    return {
      reply: `জান, তোমার হিসাবের উত্তর হলো: ${calc.toLocaleString('bn-BD')}।`,
    };
  }

  // 3. Expense / Income quick offline capture
  const moneyMatch = /(\d+(?:\.\d+)?)\s*(?:টাকা|taka|tk)/i.exec(q);
  if (moneyMatch) {
    const amount = Number(moneyMatch[1]);
    if (Number.isFinite(amount) && amount > 0) {
      const isIncome = /(আয়|বেতন|পেয়েছি|জমা|income|salary)/i.test(qLower);
      return {
        reply: `জান, অফলাইন মোডেই তোমার ${amount} টাকা ${isIncome ? 'আয়' : 'খরচ'} হিসেবে হিসাবে লিখে রেখেছি।`,
        newFinance: {
          type: isIncome ? 'income' : 'expense',
          amount,
          category: isIncome ? 'আয়' : 'দৈনন্দিন খরচ',
          note: q,
        },
      };
    }
  }

  // 4. Finance summary query
  if (/(খরচ|আয়|হিসাব|ব্যালেন্স|বাজেট)/i.test(qLower)) {
    const income = finances
      .filter((f) => f.type === 'income')
      .reduce((acc, f) => acc + f.amount, 0);
    const expense = finances
      .filter((f) => f.type === 'expense')
      .reduce((acc, f) => acc + f.amount, 0);
    return {
      reply: `জান, তোমার স্থানীয় হিসাবে মোট আয় ${income} টাকা, মোট খরচ ${expense} টাকা এবং বর্তমান ব্যালেন্স ${income - expense} টাকা।`,
    };
  }

  // 5. Task / Reminder quick capture or list
  if (/(মনে করিয়ে দিও|টাস্ক|কাজের তালিকা|রিমাইন্ডার)/i.test(qLower)) {
    if (/(কী কী|দেখাও|তালিকা|আছে)/i.test(qLower)) {
      const pending = tasks.filter((t) => !t.completed);
      if (pending.length === 0) {
        return {
          reply: 'জান, এই মুহূর্তে কোনো বাকি থাকা কাজ বা রিমাইন্ডার নেই।',
        };
      }
      const list = pending
        .slice(0, 5)
        .map((t, idx) => `${idx + 1}. ${t.title}`)
        .join('\n');
      return {
        reply: `জান, তোমার ${pending.length}টি কাজ বাকি আছে:\n${list}`,
      };
    }
    return {
      reply: `জান, অফলাইনে তোমার এই রিমাইন্ডারটি লিখে রাখলাম: "${q}"।`,
      newTask: {
        title: q,
        category: 'alarm',
      },
    };
  }

  // 6. Explicit remember instruction offline
  if (/(মনে রেখো|সেভ করো|নোট রাখো)/i.test(qLower)) {
    return {
      reply: 'জান, তোমার কথাটা আমি অফলাইন মেমোরি ভল্টে স্থায়ীভাবে মনে রেখেছি।',
      newMemory: {
        category: 'note',
        key: q.slice(0, 36),
        content: q,
      },
    };
  }

  // 7. Search permanent memories locally
  const tokens = qLower
    .split(/\s+/)
    .map((t) => t.replace(/[?,।!]/g, ''))
    .filter((t) => t.length >= 2);

  if (tokens.length > 0) {
    const matches = memories.filter((m) => {
      const hay = `${m.key} ${m.content}`.toLowerCase();
      return tokens.some((tok) => hay.includes(tok));
    });
    if (matches.length > 0) {
      const top = matches
        .slice(0, 3)
        .map((m) => `• ${m.key}: ${m.content}`)
        .join('\n');
      return {
        reply: `জান, অফলাইন মেমোরিতে তোমার এই তথ্যগুলো পেলাম:\n${top}`,
      };
    }
  }

  return {
    reply:
      'জান, আমি এখন অফলাইন মোডে আছি। ইন্টারনেট না থাকলেও আমি তোমার স্থায়ী স্মৃতি খুঁজতে, কাজের তালিকা ও আয়-খরচের হিসাব রাখতে এবং সহজ হিসাব-নিকাশ করতে পারি। অনলাইন AI ব্রেইন ও ওয়েব সার্চ চাইলে অফলাইন মোড বন্ধ করো জান।',
  };
}
