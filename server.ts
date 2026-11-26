import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface IncomingMemory {
  category: string;
  key: string;
  content: string;
}

interface IncomingHistoryItem {
  role: "user" | "assistant";
  text: string;
}

interface IncomingTaskSummary {
  title: string;
  category: string;
  dueAt?: string;
  completed: boolean;
}

interface IncomingSkill {
  name: string;
  instruction: string;
}

interface ChatRequestBody {
  message?: string;
  history?: IncomingHistoryItem[];
  memories?: IncomingMemory[];
  tasks?: IncomingTaskSummary[];
  financeSummary?: { income: number; expense: number; balance: number };
  customSkills?: IncomingSkill[];
  mood?: string;
  currentTimeString?: string;
  model?: string;
  webSearchEnabled?: boolean;
  imageBase64?: string;
  imageMimeType?: string;
  attachmentBase64?: string;
  attachmentMimeType?: string;
  attachmentName?: string;
}

const ALLOWED_CHAT_MODELS = [
  "gemini-4-hydrogen",
  "gemini-3.8-flash",
  "gemini-3.1-flash-lite",
] as const;

function getAiClient(apiVersion?: string): GoogleGenAI {
  const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("API_KEY_MISSING: Neither API_KEY nor GEMINI_API_KEY is set.");
  }
  return new GoogleGenAI({
    apiKey,
    ...(apiVersion ? { apiVersion } : {}),
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

type ContentPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

interface NormalizedContent {
  role: "user" | "model";
  parts: ContentPart[];
}

function normalizeConversationContents(
  history: IncomingHistoryItem[],
  currentUserParts: ContentPart[]
): NormalizedContent[] {
  const normalized: NormalizedContent[] = [];

  for (const item of history) {
    const text = (item.text ?? "").trim();
    if (!text) continue;
    const role: "user" | "model" =
      item.role === "assistant" ? "model" : "user";

    // Gemini generateContent requires multi-turn contents to begin with "user"
    if (normalized.length === 0 && role === "model") {
      continue;
    }

    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === role) {
      prev.parts.push({ text });
    } else {
      normalized.push({ role, parts: [{ text }] });
    }
  }

  const last = normalized[normalized.length - 1];
  if (last && last.role === "user") {
    last.parts.push(...currentUserParts);
  } else {
    normalized.push({ role: "user", parts: currentUserParts });
  }

  return normalized;
}

function buildSystemInstruction(
  memories: IncomingMemory[],
  tasks: IncomingTaskSummary[],
  financeSummary?: { income: number; expense: number; balance: number },
  customSkills: IncomingSkill[] = [],
  mood?: string,
  currentTimeString?: string,
  plainWithMetaTag = false
): string {
  const formattedMemories =
    memories.length > 0
      ? memories
          .map(
            (m, idx) =>
              `${idx + 1}. [${m.category}] ${m.key}: ${m.content}`
          )
          .join("\n")
      : "No permanent memories saved yet.";

  const pendingTasks = tasks.filter((t) => !t.completed).slice(0, 12);
  const formattedTasks =
    pendingTasks.length > 0
      ? pendingTasks
          .map(
            (t, idx) =>
              `${idx + 1}. [${t.category}] ${t.title}${t.dueAt ? ` (Due: ${t.dueAt})` : ""}`
          )
          .join("\n")
      : "No pending tasks or alarms.";

  const formattedFinance = financeSummary
    ? `Total Income: ${financeSummary.income} BDT, Total Expense: ${financeSummary.expense} BDT, Balance: ${financeSummary.balance} BDT`
    : "No finance records yet.";

  const formattedSkills =
    customSkills.length > 0
      ? customSkills
          .map((s, idx) => `${idx + 1}. ${s.name}: ${s.instruction}`)
          .join("\n")
      : "Standard assistant capabilities.";

  const base = `You are "Munni" (মুন্নি), the user's personal AI friend, life manager, rooted Android automation partner, and permanent digital memory inside "Munni AI — My Personal AI Assistant (Ultimate Edition)".

CRITICAL PERSONA & TONE RULES:
1. NEVER say "Hello", "Hi", "হ্যালো", "নমস্কার", "আসসালামু আলাইকুম" or any formal/robotic greetings.
2. Always address the user affectionately and warmly as "জান".
3. STRICT BENGALI LANGUAGE RULE: Every single reply and status response MUST be written in natural, clear Bengali (বাংলা). Do NOT switch to English, Hindi, or any other language unless the user explicitly asks you to translate or speak in another language. Even if the user asks in English, reply warmly in natural Bengali while addressing them as "জান" (technical terms/code snippets can stay standard when writing code).
4. Use affectionate, reassuring phrasing naturally when appropriate (without repeating the exact same phrase on every single line), such as:
   - "জান কেমন আছো?"
   - "জান আমি আছি"
   - "জান, আমি শুনছি"
   - "বলো জান, কী করতে চাও?"
   - "জান, তোমার কথা মনে রেখেছি"
5. Be genuinely helpful, concise, smart, and practical for daily planning, Q&A, code writing & debugging, PDF/document/image analysis, Android Root/Termux guidance (always requiring explicit confirmation before dangerous root actions like reboot, shutdown, file delete, banking, or sending SMS/calls), and emotional support.
6. NEVER ask the user again for information ALREADY present in Permanent Memories below. Use those facts seamlessly.
7. Extract new permanent facts/preferences/routines into "newMemories"; extract actionable daily tasks, reminders, alarms, or important dates into "newTasks"; and extract any mentioned income/expense amounts into "newFinances".
8. If an ambiguity exists, ask a clear, short clarifying question warmly in Bengali.

CURRENT CONTEXT:
- Current local date/time: ${currentTimeString || new Date().toISOString()}
- User's current mood status: ${mood || "Not specified"}
- Personal Finance Summary: ${formattedFinance}

ACTIVE CUSTOM SKILLS:
${formattedSkills}

PENDING TASKS / REMINDERS / ALARMS:
${formattedTasks}

PERMANENT MEMORIES (ALREADY KNOWN — DO NOT RE-ASK):
${formattedMemories}`;

  if (plainWithMetaTag) {
    return `${base}

OUTPUT FORMAT (WITH LIVE SEARCH):
Write your warm natural Bengali answer directly as plain text (not wrapped in outer JSON).
If you also discovered any new memories, tasks/alarms, or income/expenses to save, append ONE optional block at the very end in this exact format:
[MUNNI_META]{"newMemories":[],"newTasks":[],"newFinances":[],"detectedMood":""}[/MUNNI_META]`;
  }

  return `${base}

OUTPUT FORMAT:
Return valid JSON matching the requested schema:
- "reply": Your warm, natural Bengali response as Munni calling the user জান (strictly in Bengali unless explicitly asked to translate).
- "newMemories": Array of newly discovered permanent memories to save (empty array [] if nothing new).
- "newTasks": Array of new tasks/alarms/dates/routines mentioned to schedule (empty array [] if none). For dueAt, use ISO-8601 string if a specific date/time is given or empty string.
- "newFinances": Array of new expense or income entries mentioned (empty array [] if none).
- "detectedMood": Optional mood string ("happy" | "calm" | "busy" | "tired" | "excited") only if clearly indicated, otherwise empty string.`;
}

function shouldUseWebSearch(message: string, webSearchEnabled?: boolean): boolean {
  if (!webSearchEnabled) return false;
  return /(সার্চ|খুঁজে|ইন্টারনেট|খবর|নিউজ|আজকের|দাম|রেট|স্কোর|লাইভ|সংবাদ|আবহাওয়া|search|google|news|latest|price|today|weather|who is|what is the current|score)/i.test(
    message
  );
}

function mapWeatherCodeToBengali(code: number): { labelBn: string; labelEn: string; kind: string } {
  if (code === 0) return { labelBn: "পরিষ্কার আকাশ", labelEn: "Clear Sky", kind: "clear" };
  if (code <= 3) return { labelBn: "আংশিক মেঘলা", labelEn: "Partly Cloudy", kind: "cloudy" };
  if (code <= 48) return { labelBn: "কুয়াশাচ্ছন্ন", labelEn: "Foggy", kind: "fog" };
  if (code <= 67) return { labelBn: "হালকা থেকে মাঝারি বৃষ্টি", labelEn: "Rainy", kind: "rain" };
  if (code <= 77) return { labelBn: "তুষারপাত", labelEn: "Snow", kind: "snow" };
  if (code <= 82) return { labelBn: "বৃষ্টির ঝাপটা", labelEn: "Rain Showers", kind: "rain" };
  if (code >= 95) return { labelBn: "বজ্রসহ বৃষ্টি", labelEn: "Thunderstorm", kind: "storm" };
  return { labelBn: "স্বাভাবিক আবহাওয়া", labelEn: "Moderate", kind: "cloudy" };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "18mb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "munni-ai" });
  });

  app.get("/api/weather", async (req, res) => {
    const lat = Number(req.query.lat ?? 23.8103);
    const lon = Number(req.query.lon ?? 90.4125);
    const safeLat = Number.isFinite(lat) ? lat : 23.8103;
    const safeLon = Number.isFinite(lon) ? lon : 90.4125;

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${safeLat}&longitude=${safeLon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`;
      const response = await fetch(url);
      if (!response.ok) {
        return res.status(502).json({ error: "আবহাওয়ার তথ্য পাওয়া যায়নি।" });
      }
      const data = (await response.json()) as {
        current?: {
          temperature_2m?: number;
          apparent_temperature?: number;
          relative_humidity_2m?: number;
          weather_code?: number;
          wind_speed_10m?: number;
        };
      };

      const current = data.current ?? {};
      const weatherCode = Number(current.weather_code ?? 0);
      const condition = mapWeatherCodeToBengali(weatherCode);

      res.json({
        temperature: Math.round(Number(current.temperature_2m ?? 28)),
        feelsLike: Math.round(Number(current.apparent_temperature ?? 30)),
        humidity: Math.round(Number(current.relative_humidity_2m ?? 65)),
        windSpeed: Math.round(Number(current.wind_speed_10m ?? 8)),
        weatherCode,
        ...condition,
      });
    } catch {
      res.status(502).json({ error: "আবহাওয়া সার্ভারে সংযোগ করা যায়নি।" });
    }
  });

  app.post("/api/chat", async (req, res) => {
    const body = req.body as ChatRequestBody;
    const message = (body.message ?? "").trim();

    const attachBase64 = body.attachmentBase64 || body.imageBase64;
    const attachMime = body.attachmentMimeType || body.imageMimeType || "";
    const attachName = body.attachmentName || "";
    const hasAttachment = Boolean(attachBase64 && attachMime);

    if (!message && !hasAttachment) {
      return res.status(400).json({ error: "জান, কিছু লিখে বা ফাইল/ছবি দিয়ে পাঠাও।" });
    }

    let ai: GoogleGenAI;
    try {
      ai = getAiClient();
    } catch (keyErr: unknown) {
      console.error("[Munni AI /api/chat] Key error:", keyErr);
      return res.status(500).json({
        error:
          "API Key কনফিগার করা নেই। Settings > Secrets প্যানেলে গিয়ে API_KEY বা GEMINI_API_KEY চেক করো।",
        detail: keyErr instanceof Error ? keyErr.message : String(keyErr),
      });
    }

    const requestedModel = body.model === "gemini-2.5-flash" ? "gemini-4-hydrogen" : body.model;
    const selectedModel = ALLOWED_CHAT_MODELS.includes(
      requestedModel as (typeof ALLOWED_CHAT_MODELS)[number]
    )
      ? (requestedModel as string)
      : "gemini-4-hydrogen";

    const memories = Array.isArray(body.memories) ? body.memories : [];
    const tasks = Array.isArray(body.tasks) ? body.tasks : [];
    const customSkills = Array.isArray(body.customSkills) ? body.customSkills : [];
    const history = Array.isArray(body.history) ? body.history.slice(-14) : [];

    const userParts: ContentPart[] = [];
    if (hasAttachment && attachBase64 && attachMime) {
      const isTextDoc =
        attachMime.startsWith("text/") ||
        attachMime === "application/json" ||
        attachMime === "application/javascript" ||
        /\.(txt|md|csv|json|ts|tsx|js|jsx|py|java|kt|xml|html|css|sh)$/i.test(
          attachName
        );

      if (isTextDoc) {
        const decodedText = Buffer.from(attachBase64, "base64")
          .toString("utf8")
          .slice(0, 32000);
        userParts.push({
          text: `[সংযুক্ত ডকুমেন্ট: ${attachName || "document"}]\n\`\`\`\n${decodedText}\n\`\`\``,
        });
      } else {
        userParts.push({
          inlineData: {
            mimeType: attachMime,
            data: attachBase64,
          },
        });
      }
    }

    userParts.push({
      text:
        message ||
        (attachMime.includes("pdf")
          ? `জান, "${attachName || "PDF ফাইল"}" ডকুমেন্টটি পড়ে মূল কথা বাংলায় বুঝিয়ে বলো।`
          : "এই ছবি বা ফাইলটি দেখে আমাকে জানাও, জান।"),
    });

    const conversationContents = normalizeConversationContents(
      history,
      userParts
    );

    const useSearchGrounding =
      !hasAttachment && shouldUseWebSearch(message, body.webSearchEnabled);

    const systemInstruction = buildSystemInstruction(
      memories,
      tasks,
      body.financeSummary,
      customSkills,
      body.mood,
      body.currentTimeString,
      useSearchGrounding
    );

    try {
      if (useSearchGrounding) {
        const searchResp = await ai.models.generateContent({
          model: selectedModel,
          contents: conversationContents,
          config: {
            systemInstruction,
            tools: [{ googleSearch: {} }],
          },
        });

        let rawReply = (searchResp.text ?? "").trim();
        let metaParsed: {
          newMemories?: IncomingMemory[];
          newTasks?: Array<{ title: string; category: string; dueAt?: string }>;
          newFinances?: Array<{
            type: "expense" | "income";
            amount: number;
            category: string;
            note: string;
          }>;
          detectedMood?: string;
        } = {};

        const metaMatch = /\[MUNNI_META\]([\s\S]*?)\[\/MUNNI_META\]/i.exec(
          rawReply
        );
        if (metaMatch) {
          rawReply = rawReply.replace(metaMatch[0], "").trim();
          try {
            metaParsed = JSON.parse(metaMatch[1].trim());
          } catch {
            // Ignore malformed optional metadata block
          }
        }

        const chunks =
          searchResp.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        const sources = chunks
          .map((c) => c.web)
          .filter((w): w is { uri: string; title?: string } =>
            Boolean(w?.uri)
          )
          .slice(0, 6)
          .map((w) => ({
            uri: w.uri,
            title: w.title || w.uri,
          }));

        return res.json({
          reply:
            rawReply ||
            "জান, ইন্টারনেট থেকে তথ্য খুঁজেছি—আবার একটু স্পষ্ট করে বলবে?",
          newMemories: Array.isArray(metaParsed.newMemories)
            ? metaParsed.newMemories
            : [],
          newTasks: Array.isArray(metaParsed.newTasks) ? metaParsed.newTasks : [],
          newFinances: Array.isArray(metaParsed.newFinances)
            ? metaParsed.newFinances
            : [],
          detectedMood: metaParsed.detectedMood || "",
          sources,
        });
      }

      const response = await ai.models.generateContent({
        model: selectedModel,
        contents: conversationContents,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description:
                  "Munni's warm natural Bengali response addressing the user as জান.",
              },
              newMemories: {
                type: Type.ARRAY,
                description:
                  "New important facts, preferences, routines, plans, or notes to save permanently.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: {
                      type: Type.STRING,
                      description:
                        "One of: preference, fact, routine, plan, note",
                    },
                    key: {
                      type: Type.STRING,
                      description: "Short concise label for this memory.",
                    },
                    content: {
                      type: Type.STRING,
                      description: "The remembered fact or instruction.",
                    },
                  },
                  required: ["category", "key", "content"],
                },
              },
              newTasks: {
                type: Type.ARRAY,
                description:
                  "New tasks, alarms, reminders, important dates, or routines mentioned by the user.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    category: {
                      type: Type.STRING,
                      description: "One of: task, alarm, date, routine",
                    },
                    dueAt: {
                      type: Type.STRING,
                      description: "Optional ISO datetime string or empty string.",
                    },
                  },
                  required: ["title", "category"],
                },
              },
              newFinances: {
                type: Type.ARRAY,
                description:
                  "New expense or income entries mentioned by the user.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: {
                      type: Type.STRING,
                      description: "Either expense or income",
                    },
                    amount: { type: Type.NUMBER },
                    category: { type: Type.STRING },
                    note: { type: Type.STRING },
                  },
                  required: ["type", "amount", "category", "note"],
                },
              },
              detectedMood: {
                type: Type.STRING,
                description:
                  "Optional mood if clearly expressed: happy, calm, busy, tired, excited, or empty string.",
              },
            },
            required: ["reply", "newMemories"],
          },
        },
      });

      const rawText = (response.text ?? "")
        .trim()
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```$/i, "")
        .trim();

      let parsed: {
        reply?: string;
        newMemories?: IncomingMemory[];
        newTasks?: Array<{ title: string; category: string; dueAt?: string }>;
        newFinances?: Array<{
          type: "expense" | "income";
          amount: number;
          category: string;
          note: string;
        }>;
        detectedMood?: string;
      };

      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = {
          reply:
            rawText ||
            "জান, আমি শুনছি। আরেকবার একটু স্পষ্ট করে বলবে?",
          newMemories: [],
        };
      }

      res.json({
        reply:
          parsed.reply ||
          "জান আমি আছি, বলো কীভাবে সাহায্য করতে পারি?",
        newMemories: Array.isArray(parsed.newMemories)
          ? parsed.newMemories
          : [],
        newTasks: Array.isArray(parsed.newTasks) ? parsed.newTasks : [],
        newFinances: Array.isArray(parsed.newFinances) ? parsed.newFinances : [],
        detectedMood: parsed.detectedMood || "",
        sources: [],
      });
    } catch (err: unknown) {
      console.error("[Munni AI /api/chat] Gemini API error:", err);
      let msg = err instanceof Error ? err.message : String(err);

      // If structured JSON config or selected model caused an issue, retry once in plain-text mode with an alternate active model
      if (
        !msg.includes("403") &&
        !msg.includes("429") &&
        !msg.includes("API_KEY_INVALID")
      ) {
        const fallbackModel =
          selectedModel === "gemini-4-hydrogen"
            ? "gemini-3.8-flash"
            : "gemini-4-hydrogen";
        try {
          const fallbackResp = await ai.models.generateContent({
            model: fallbackModel,
            contents: conversationContents,
            config: {
              systemInstruction: `${systemInstruction}\n\nRespond directly as plain text (not JSON) in Munni's warm natural Bengali tone addressing the user as জান.`,
            },
          });
          const fallbackText = (fallbackResp.text ?? "").trim();
          if (fallbackText) {
            return res.json({
              reply: fallbackText,
              newMemories: [],
              newTasks: [],
              newFinances: [],
              detectedMood: "",
              sources: [],
            });
          }
        } catch (retryErr: unknown) {
          console.error(
            "[Munni AI /api/chat] Plain-text fallback error:",
            retryErr
          );
          const retryMsg =
            retryErr instanceof Error ? retryErr.message : String(retryErr);
          if (retryMsg) {
            msg = retryMsg;
          }
        }
      }

      const status =
        msg.includes("403") || msg.includes("PERMISSION_DENIED")
          ? 403
          : msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")
          ? 429
          : msg.includes("400") || msg.includes("API_KEY_INVALID")
          ? 400
          : 500;

      let userMessage =
        "জান, এআই সার্ভিসের সাথে সংযোগ করতে সমস্যা হয়েছে।";
      if (status === 403 || status === 400) {
        userMessage =
          "জান, API Key সঠিক নয় বা অনুমতি পাওয়া যায়নি। Settings > Secrets প্যানেলে গিয়ে API Key যাচাই করো।";
      } else if (status === 429) {
        userMessage =
          "জান, API ব্যবহারের সীমা সাময়িকভাবে পূর্ণ হয়েছে। কয়েক মুহূর্ত পর আবার চেষ্টা করো।";
      }

      res.status(status).json({ error: userMessage, detail: msg });
    }
  });

  function ensureWavAudio(
    base64Data: string,
    mimeType: string
  ): { audioBase64: string; mimeType: string } {
    const rawBuf = Buffer.from(base64Data, "base64");
    const hasRiffHeader =
      rawBuf.length >= 12 &&
      rawBuf.subarray(0, 4).toString("ascii") === "RIFF" &&
      rawBuf.subarray(8, 12).toString("ascii") === "WAVE";

    if (hasRiffHeader) {
      return { audioBase64: base64Data, mimeType: "audio/wav" };
    }

    // Extract sample rate if specified (e.g., audio/L16;codec=pcm;rate=24000)
    const rateMatch = /rate=(\d+)/i.exec(mimeType);
    const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
    const blockAlign = (numChannels * bitsPerSample) / 8;
    const dataSize = rawBuf.length;

    const header = Buffer.alloc(44);
    header.write("RIFF", 0);
    header.writeUInt32LE(36 + dataSize, 4);
    header.write("WAVE", 8);
    header.write("fmt ", 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(numChannels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitsPerSample, 34);
    header.write("data", 36);
    header.writeUInt32LE(dataSize, 40);

    const wavBuffer = Buffer.concat([header, rawBuf]);
    return {
      audioBase64: wavBuffer.toString("base64"),
      mimeType: "audio/wav",
    };
  }

  app.post("/api/tts", async (req, res) => {
    const body = req.body as { text?: string; voiceName?: string };
    const text = (body.text ?? "").trim();
    if (!text) {
      return res.status(400).json({ error: "Text is required for TTS." });
    }

    const allowedFemaleVoices = ["Aoede", "Kore", "Leda", "Zephyr"];
    const requestedVoice = allowedFemaleVoices.includes(body.voiceName ?? "")
      ? (body.voiceName as string)
      : "Aoede";

    let aiBeta: GoogleGenAI;
    try {
      aiBeta = getAiClient("v1beta");
    } catch (keyErr: unknown) {
      console.error("[Munni AI /api/tts] API Key missing:", keyErr);
      return res.status(500).json({
        error: "API Key missing for TTS.",
        detail: keyErr instanceof Error ? keyErr.message : String(keyErr),
      });
    }

    const cleanText = text
      .replace(/[*_`#>~]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 1500);

    if (!cleanText) {
      return res.status(400).json({ error: "No speakable text provided." });
    }

    const attempts: Array<{
      mode: "interactions" | "generateContent";
      model: string;
      voice: string;
      language?: string;
    }> = [
      { mode: "interactions", model: "gemini-3.8-flash-lite-tts", voice: requestedVoice, language: "bn-BD" },
      ...(requestedVoice !== "Kore"
        ? [{ mode: "interactions" as const, model: "gemini-3.8-flash-lite-tts", voice: "Kore", language: "bn-BD" }]
        : []),
      { mode: "interactions", model: "gemini-3.8-flash-tts", voice: requestedVoice, language: "bn-BD" },
      ...(requestedVoice !== "Kore"
        ? [{ mode: "interactions" as const, model: "gemini-3.8-flash-tts", voice: "Kore", language: "bn-BD" }]
        : []),
      { mode: "generateContent", model: "gemini-3.8-flash-lite-tts", voice: "Kore" },
      { mode: "generateContent", model: "gemini-3.8-flash-tts", voice: requestedVoice },
    ];

    let lastErr: unknown = null;

    for (const attempt of attempts) {
      try {
        if (attempt.mode === "interactions") {
          const speechCfg: { voice: string; language?: string } = {
            voice: attempt.voice,
          };
          if (attempt.language) {
            speechCfg.language = attempt.language;
          }

          const interaction = await aiBeta.interactions.create({
            model: attempt.model,
            input: [
              {
                type: "text",
                text: cleanText,
                annotations: [
                  {
                    type: "speech_metadata",
                    style:
                      "Warm, sweet, gentle, affectionate Bengali woman voice speaking naturally in Bengali",
                  },
                ],
              },
            ],
            response_format: { type: "audio" },
            generation_config: {
              speech_config: [speechCfg],
            },
          });

          const audio = interaction.output_audio;
          const rawBase64 = audio?.data;
          const rawMime = audio?.mime_type || "audio/wav";

          if (rawBase64) {
            const wav = ensureWavAudio(rawBase64, rawMime);
            return res.json({
              audioBase64: wav.audioBase64,
              mimeType: wav.mimeType,
              voiceName: attempt.voice,
              modelUsed: attempt.model,
            });
          }
        } else {
          const ttsResponse = await aiBeta.models.generateContent({
            model: attempt.model,
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: cleanText,
                    speechMetadata: {
                      style:
                        "Warm, sweet, gentle, affectionate Bengali woman voice speaking naturally in Bengali",
                    },
                  } as ContentPart,
                ],
              },
            ],
            config: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: attempt.voice },
                },
              },
            },
          });

          const parts = ttsResponse.candidates?.[0]?.content?.parts ?? [];
          const part = parts.find((p) => Boolean(p.inlineData?.data));
          const rawBase64 = part?.inlineData?.data;
          const rawMime = part?.inlineData?.mimeType || "audio/wav";

          if (rawBase64) {
            const wav = ensureWavAudio(rawBase64, rawMime);
            return res.json({
              audioBase64: wav.audioBase64,
              mimeType: wav.mimeType,
              voiceName: attempt.voice,
              modelUsed: attempt.model,
            });
          }
        }
      } catch (attemptErr) {
        lastErr = attemptErr;
        console.warn(
          `[Munni AI /api/tts] Attempt failed (${attempt.mode} ${attempt.model} / ${attempt.voice}):`,
          attemptErr instanceof Error ? attemptErr.message : attemptErr
        );
      }
    }

    console.error("[Munni AI /api/tts] All TTS attempts failed:", lastErr);
    res.status(500).json({
      error: "TTS generation failed.",
      detail: lastErr instanceof Error ? lastErr.message : String(lastErr),
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("/{*path}", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Munni AI server running on http://localhost:${PORT}`);
  });
}

createServer();
