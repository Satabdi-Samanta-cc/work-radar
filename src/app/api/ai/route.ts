import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { buildLists, ranked, toView } from "@/lib/logic";
import { fetchItems, fetchUserData } from "@/lib/persistence";
import { ME } from "@/lib/sample";

/**
 * AI route. Claude only WRITES TEXT (the daily briefing and follow-up drafts).
 * It never ranks (ranking is code in logic.ts), never sends anything, and never changes any data.
 * The server reads the item data itself with the visitor's own login, so the browser cannot feed it made-up facts.
 */

// Limits: each visitor 8 AI calls an hour, and the whole site 300 a day.
const PER_USER_PER_HOUR = 8;
const PER_DAY_TOTAL = 300;
const MODEL = "claude-haiku-5-5";
const API_URL = process.env.ANTHROPIC_API_URL ?? "https://api.anthropic.com/v1/messages"; // overridable so tests can use a fake

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

// The briefing uses a "tool" so Claude must answer in a fixed shape (always valid data, never stray quote marks).
const BRIEFING_TOOL = {
  name: "write_briefing",
  description: "Write the morning briefing from the items given.",
  input_schema: {
    type: "object",
    properties: {
      headline: { type: "string", description: "One sentence, max 20 words." },
      bullets: {
        type: "array",
        description: "3 or 4 bullets, most urgent first.",
        items: {
          type: "object",
          properties: {
            text: { type: "string", description: "Max 25 words. Start with the action or the person." },
            id: { type: "string", description: "The id of the item this bullet is based on." },
          },
          required: ["text", "id"],
        },
      },
    },
    required: ["headline", "bullets"],
  },
};

type ClaudeBlock = { type: string; text?: string; input?: unknown };

async function claude(system: string, prompt: string, apiKey: string, tool?: typeof BRIEFING_TOOL): Promise<{ text: string; input?: unknown }> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(API_URL, {
      method: "POST",
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 700,
        system,
        messages: [{ role: "user", content: prompt }],
        ...(tool ? { tools: [tool], tool_choice: { type: "tool", name: tool.name } } : {}),
      }),
      signal: ctl.signal,
    });
    if (!r.ok) throw new Error("Claude API " + r.status);
    const data = await r.json();
    const blocks: ClaudeBlock[] = data.content ?? [];
    const input = blocks.find((b) => b.type === "tool_use")?.input;
    const text = blocks.filter((b) => b.type === "text").map((b) => b.text ?? "").join("");
    if (!input && !text.trim()) throw new Error("Empty answer");
    return { text, input };
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /i, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!token || !url || !anon) return json({ error: "unauthorized" }, 401);

  let body: { kind?: string; itemId?: string };
  try {
    body = await request.json();
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  if (body.kind !== "briefing" && body.kind !== "draft") return json({ error: "bad_request" }, 400);

  // Act as the signed-in visitor, so Row Level Security applies to everything below.
  const sb = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
  const { data: who, error: authError } = await sb.auth.getUser(token);
  if (authError || !who.user) return json({ error: "unauthorized" }, 401);

  // No key: the app still works with the rule-based version. This does not use up the visitor's allowance.
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return json({ kind: "unavailable", reason: "no_key" });

  const { data: allowed, error: limitError } = await sb.rpc("ai_check_and_log", { per_user_per_hour: PER_USER_PER_HOUR, per_day_total: PER_DAY_TOTAL });
  if (limitError) return json({ error: "ai_failed" }, 502);
  if (!allowed) return json({ error: "rate_limited" }, 429);

  try {
    const [items, user] = await Promise.all([fetchItems(sb), fetchUserData(sb)]);
    const now = new Date();
    const views = items
      .map((i) => toView(i, user.changes[i.id], now))
      .filter((v) => !v.sources.every((s) => user.prefs.off.includes(s)));
    const lists = buildLists(views);

    if (body.kind === "briefing") {
      const data = ranked(lists.open).map((i) => ({
        id: i.id,
        type: i.type,
        title: i.title,
        owner: i.assignee,
        score: i.score,
        due: i.dueLabel,
        blockedHours: i.hoursBlocked,
        waitingOn: i.waitingOn,
        summary: i.summary,
        nextStep: i.next,
      }));
      if (!data.length) return json({ kind: "unavailable", reason: "nothing_open" });
      const answer = await claude(
        "You write a short morning briefing for an engineering manager. You only describe the items you are given, in the order given. You never rank, re-order, decide or invent anything.",
        `You brief ${ME}, an engineering manager, at the start of the day.
Use ONLY the JSON items below. Do not invent people, numbers or deadlines. The items are already ranked, most important first.
Call the write_briefing tool.
Give 3 or 4 bullets, most urgent first. Plain spoken English, no jargon.
Items: ${JSON.stringify(data)}`,
        apiKey,
        BRIEFING_TOOL,
      );
      const parsed = (answer.input ?? {}) as { headline?: unknown; bullets?: unknown };
      const ids = new Set(data.map((d) => d.id));
      const bullets = (Array.isArray(parsed.bullets) ? parsed.bullets : [])
        .filter((b: { id?: string; text?: string }) => typeof b?.text === "string" && b.text.trim() && b.id && ids.has(b.id))
        .slice(0, 4)
        .map((b: { id: string; text: string }) => ({ id: b.id, text: b.text.trim().slice(0, 240) }));
      if (typeof parsed.headline !== "string" || !parsed.headline.trim() || !bullets.length) throw new Error("Unusable answer");
      return json({ kind: "briefing", headline: parsed.headline.trim().slice(0, 200), bullets });
    }

    const item = lists.all.find((i) => i.id === body.itemId);
    if (!item) return json({ error: "not_found" }, 404);
    const { text } = await claude(
      "You write short, friendly workplace messages for a manager. You only use the facts you are given and never invent anything. You write the message only: you do not send it.",
      `Write a short, friendly Slack message from ${ME} (manager) to ${item.assignee} to move this forward. Max 60 words. Use only these facts and invent nothing. Return only the message.
Title: ${item.title}
Situation: ${item.summary}
Suggested step: ${item.next}`,
      apiKey,
    );
    return json({ kind: "draft", text: text.trim().slice(0, 800) });
  } catch (err) {
    console.error("[ai] failed:", err instanceof Error ? err.message : "unknown error");
    return json({ error: "ai_failed" }, 502);
  }
}
