import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Change, Item, ItemType, Message, Prefs, Priority, Source } from "./types";

/**
 * Everything that talks to Supabase lives here.
 * Sample data is read-only; each visitor's changes and preferences are stored under their own
 * (anonymous) user id, and Row Level Security stops anyone seeing or changing another visitor's rows.
 */

export const DEFAULT_PREFS: Prefs = {
  urgent: true,
  blockers: true,
  briefing: true,
  updates: false,
  theme: "system",
  off: [],
  read: [],
};

let client: SupabaseClient | null = null;
export function supabase(): SupabaseClient {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) throw new Error("Supabase is not configured");
    client = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } });
  }
  return client;
}

const FLAG = "wr-signed-in";
export const wasSignedIn = () => {
  try {
    return localStorage.getItem(FLAG) === "1";
  } catch {
    return false;
  }
};
const setFlag = (on: boolean) => {
  try {
    if (on) localStorage.setItem(FLAG, "1");
    else localStorage.removeItem(FLAG);
  } catch {}
};

/**
 * "Log in as Priya Nair": reuse this browser's anonymous Supabase user if there is one,
 * otherwise create one. Logging out only hides the app, so the same visitor keeps their changes next time.
 */
export async function signInDemo(): Promise<void> {
  const sb = supabase();
  const { data } = await sb.auth.getSession();
  if (!data.session) {
    const { error } = await sb.auth.signInAnonymously();
    if (error) throw error;
  }
  setFlag(true);
}
export function signOutDemo() {
  setFlag(false);
}

/** A session is needed for Row Level Security. Recreate it if it has gone. */
async function ensureSession() {
  const sb = supabase();
  const { data } = await sb.auth.getSession();
  if (!data.session) {
    const { error } = await sb.auth.signInAnonymously();
    if (error) throw error;
  }
  return sb;
}

interface ItemRow {
  id: string;
  type: ItemType;
  title: string;
  owner: string;
  priority: Priority;
  due_offset: number | null;
  hours_blocked: number;
  waiting_on: string;
  customer_impact: boolean;
  sources: Source[];
  summary: string;
  why: string;
  next_step: string;
}
interface MessageRow {
  item_id: string;
  id: string;
  position: number;
  source: Source;
  author: string;
  day_offset: number;
  time_of_day: string;
  body: string;
  url: string;
}

export const loadItems = async () => fetchItems(await ensureSession());
export const loadUserData = async () => fetchUserData(await ensureSession());

export async function fetchItems(sb: SupabaseClient): Promise<Item[]> {
  const [items, messages] = await Promise.all([
    sb.from("items").select("*").returns<ItemRow[]>(),
    sb.from("messages").select("*").order("position").returns<MessageRow[]>(),
  ]);
  if (items.error) throw items.error;
  if (messages.error) throw messages.error;
  const byItem = new Map<string, Message[]>();
  for (const m of messages.data) {
    const list = byItem.get(m.item_id) ?? [];
    list.push({ id: m.id, source: m.source, author: m.author, dayOffset: m.day_offset, time: m.time_of_day, text: m.body, url: m.url });
    byItem.set(m.item_id, list);
  }
  return items.data.map((r) => ({
    id: r.id,
    type: r.type,
    title: r.title,
    owner: r.owner,
    priority: r.priority,
    dueOffset: r.due_offset,
    hoursBlocked: r.hours_blocked,
    waitingOn: r.waiting_on,
    customerImpact: r.customer_impact,
    sources: r.sources,
    summary: r.summary,
    why: r.why,
    next: r.next_step,
    messages: byItem.get(r.id) ?? [],
  }));
}

export async function fetchUserData(sb: SupabaseClient): Promise<{ changes: Record<string, Change>; prefs: Prefs }> {
  const [ch, pr] = await Promise.all([
    sb.from("user_changes").select("item_id,status,assignee,until_label,until_at"),
    sb.from("user_prefs").select("*").maybeSingle(),
  ]);
  if (ch.error) throw ch.error;
  if (pr.error) throw pr.error;
  const changes: Record<string, Change> = {};
  for (const r of ch.data ?? []) {
    changes[r.item_id] = { status: r.status, assignee: r.assignee ?? undefined, until: r.until_label ?? undefined, untilAt: r.until_at ?? undefined };
  }
  const p = pr.data;
  const prefs: Prefs = p
    ? { urgent: p.urgent, blockers: p.blockers, briefing: p.briefing, updates: p.updates, theme: p.theme, off: p.sources_off, read: p.read_keys }
    : { ...DEFAULT_PREFS };
  return { changes, prefs };
}

/** Save (or clear, when change is undefined) this visitor's change to one item. */
export async function saveChange(itemId: string, change: Change | undefined): Promise<void> {
  const sb = await ensureSession();
  if (!change) {
    const { error } = await sb.from("user_changes").delete().eq("item_id", itemId);
    if (error) throw error;
    return;
  }
  const { error } = await sb.from("user_changes").upsert(
    {
      item_id: itemId,
      status: change.status,
      assignee: change.assignee ?? null,
      until_label: change.until ?? null,
      until_at: change.untilAt ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,item_id" },
  );
  if (error) throw error;
}

export async function savePrefs(p: Prefs): Promise<void> {
  const sb = await ensureSession();
  const { error } = await sb.from("user_prefs").upsert(
    {
      urgent: p.urgent,
      blockers: p.blockers,
      briefing: p.briefing,
      updates: p.updates,
      theme: p.theme,
      sources_off: p.off,
      read_keys: p.read,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) throw error;
}

export async function resetUserData(): Promise<void> {
  const sb = await ensureSession();
  const a = await sb.from("user_changes").delete().neq("item_id", "");
  if (a.error) throw a.error;
  const b = await sb.from("user_prefs").delete().neq("theme", "");
  if (b.error) throw b.error;
}

/** The access token of the current visitor, sent to server routes so they can rate-limit per visitor. */
export async function accessToken(): Promise<string | null> {
  try {
    const { data } = await supabase().auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}
