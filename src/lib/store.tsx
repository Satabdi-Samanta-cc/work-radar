"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { buildLists, fallbackDraft, ruleBrief, snoozeUntil, toView, type Lists } from "./logic";
import { accessToken, DEFAULT_PREFS, loadItems, loadUserData, resetUserData, saveChange, savePrefs, signInDemo, signOutDemo, wasSignedIn } from "./persistence";
import { ME, SAMPLE_ITEMS } from "./sample";
import type { Briefing, Change, Item, ItemView, Prefs, Source } from "./types";

interface Toast {
  msg: string;
  undo?: () => void;
}

interface Ctx {
  ready: boolean;
  signedIn: boolean;
  /** true when the database could not be reached: bundled sample data is shown and nothing is saved */
  offline: boolean;
  lists: Lists;
  hiddenSource: (s: Source) => boolean;
  prefs: Prefs;
  syncError: boolean;
  toast: Toast | null;
  brief: Briefing;
  briefBy: string;
  briefBusy: boolean;
  briefStale: boolean;
  writeBrief: (silent?: boolean) => Promise<void>;
  autoBrief: () => void;
  drafts: Record<string, { text: string; by: string }>;
  draftBusy: Record<string, boolean>;
  signIn: () => Promise<void>;
  signOut: () => void;
  reload: () => Promise<void>;
  done: (id: string) => void;
  reopen: (id: string) => void;
  assign: (id: string, who: string) => void;
  snooze: (id: string, label: string) => void;
  undo: () => void;
  showToast: (msg: string) => void;
  setPref: (k: "urgent" | "blockers" | "briefing" | "updates") => void;
  toggleSource: (s: Source) => void;
  setTheme: (t: Prefs["theme"]) => void;
  markRead: (k: string) => void;
  markAllRead: (keys: string[]) => void;
  toggleSyncError: () => void;
  resetDemo: () => void;
  makeDraft: (id: string) => Promise<void>;
}

const C = createContext<Ctx | null>(null);
export const useWork = () => {
  const c = useContext(C);
  if (!c) throw new Error("useWork outside provider");
  return c;
};

export function WorkProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [offline, setOffline] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [changes, setChanges] = useState<Record<string, Change>>({});
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [syncError, setSyncError] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [drafts, setDrafts] = useState<Record<string, { text: string; by: string }>>({});
  const [draftBusy, setDraftBusy] = useState<Record<string, boolean>>({});
  const [aiBrief, setAiBrief] = useState<(Briefing & { sig: string }) | null>(null);
  const [briefBusy, setBriefBusy] = useState(false);
  const [now] = useState(() => new Date());
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const prefsTouched = useRef(false);
  const offlineRef = useRef(false);

  const showToast = useCallback((msg: string, undo?: () => void) => {
    setToast({ msg, undo });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 6000);
  }, []);

  /** Run a save in the background. If it fails, tell the visitor instead of failing silently. */
  const queue = useRef<Promise<void>>(Promise.resolve());
  const persist = useCallback(
    (job: () => Promise<void>) => {
      if (offlineRef.current) return;
      // One at a time, in the order the visitor clicked, so a quick Undo then Done cannot land out of order.
      queue.current = queue.current.then(() => job()).catch(() => showToast("Could not save that change. Check your connection and try again."));
    },
    [showToast],
  );

  const loadSeq = useRef(0);
  const started = useRef(false);
  const loadAll = useCallback(async () => {
    const seq = ++loadSeq.current;
    try {
      const [its, user] = await Promise.all([loadItems(), loadUserData()]);
      if (!its.length) throw new Error("No data");
      if (seq !== loadSeq.current) return; // a newer load has started: do not overwrite what it (or the visitor) has set
      setItems(its);
      setChanges(user.changes);
      prefsTouched.current = false;
      setPrefs(user.prefs);
      offlineRef.current = false;
      setOffline(false);
    } catch {
      if (seq !== loadSeq.current) return;
      setItems(SAMPLE_ITEMS);
      setChanges({});
      prefsTouched.current = false;
      setPrefs({ ...DEFAULT_PREFS });
      offlineRef.current = true;
      setOffline(true);
    }
  }, []);

  useEffect(() => {
    if (started.current) return; // React runs effects twice in development; load only once
    started.current = true;
    (async () => {
      if (wasSignedIn()) {
        await loadAll();
        try {
          const saved = sessionStorage.getItem("wr-ai-brief");
          if (saved) setAiBrief(JSON.parse(saved));
        } catch {}
        setSignedIn(true);
      }
      setReady(true);
    })();
  }, [loadAll]);

  // Save preferences after the visitor changes them
  useEffect(() => {
    if (!prefsTouched.current) return;
    persist(() => savePrefs(prefs));
  }, [prefs, persist]);

  useEffect(() => {
    const r = document.documentElement;
    if (prefs.theme === "system") delete r.dataset.theme;
    else r.dataset.theme = prefs.theme;
    try {
      localStorage.setItem("wr-theme", prefs.theme);
    } catch {}
  }, [prefs.theme]);

  const hiddenSource = useCallback((s: Source) => prefs.off.includes(s) || (syncError && s === "Email"), [prefs.off, syncError]);

  const lists = useMemo(() => {
    const views: ItemView[] = items
      .map((i) => {
        const v = toView(i, changes[i.id], now);
        return { ...v, messages: v.messages.filter((m) => !hiddenSource(m.source)) };
      })
      .filter((v) => !v.sources.every(hiddenSource));
    return buildLists(views);
  }, [items, changes, now, hiddenSource]);

  const rules = useMemo(() => ruleBrief(lists), [lists]);
  const brief: Briefing = aiBrief ?? rules;
  const sig = useMemo(() => JSON.stringify(lists.open.map((i) => [i.id, i.assignee])), [lists.open]);

  /** Ask the server route (which calls Claude). Returns null for any kind of failure. */
  const askAI = useCallback(
    async (body: object): Promise<{ status: number; data: Record<string, unknown> } | null> => {
      if (offlineRef.current) return null;
      try {
        await queue.current; // let the visitor's latest changes reach the database first
        const token = await accessToken();
        if (!token) return null;
        const r = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
        return { status: r.status, data: await r.json().catch(() => ({})) };
      } catch {
        return null;
      }
    },
    [],
  );

  const writeBrief = useCallback(
    async (silent = false) => {
      if (briefBusy) return;
      setBriefBusy(true);
      const s = sig;
      const res = await askAI({ kind: "briefing" });
      setBriefBusy(false);
      const d = res?.data as { kind?: string; headline?: string; bullets?: Briefing["bullets"] } | undefined;
      if (res?.status === 200 && d?.kind === "briefing" && d.headline && d.bullets) {
        const made = { headline: d.headline, bullets: d.bullets, sig: s };
        setAiBrief(made);
        try {
          sessionStorage.setItem("wr-ai-brief", JSON.stringify(made));
        } catch {}
        return;
      }
      if (silent) return;
      if (res?.status === 429) showToast("You have used your AI allowance for this hour. Showing the rule-based briefing.");
      else if (res?.status === 200 && d?.kind === "unavailable") showToast("Claude is not switched on for this site yet. Showing the rule-based briefing.");
      else showToast("AI briefing is unavailable right now. Showing the rule-based one.");
    },
    [briefBusy, sig, askAI, showToast],
  );

  // Write one briefing automatically per browser session; after that the visitor decides.
  const autoBrief = () => {
    try {
      if (sessionStorage.getItem("wr-ai-auto")) return;
      sessionStorage.setItem("wr-ai-auto", "1");
    } catch {}
    void writeBrief(true);
  };

  const updatePrefs = (fn: (p: Prefs) => Prefs) => {
    prefsTouched.current = true;
    setPrefs(fn);
  };

  const change = useCallback(
    (id: string, patch: Partial<Change>, msg: string) => {
      const prev = changes[id];
      const next: Change = { ...(prev ?? { status: "open" as const }), ...patch };
      setChanges((c) => ({ ...c, [id]: next }));
      persist(() => saveChange(id, next));
      showToast(msg, () => {
        setChanges((c) => {
          const n = { ...c };
          if (prev) n[id] = prev;
          else delete n[id];
          return n;
        });
        persist(() => saveChange(id, prev));
      });
    },
    [changes, persist, showToast],
  );

  const value: Ctx = {
    ready,
    signedIn,
    offline,
    lists,
    hiddenSource,
    prefs,
    syncError,
    toast,
    brief,
    briefBy: aiBrief ? "Written by Claude" : "Rule-based summary",
    briefBusy,
    briefStale: !!aiBrief && aiBrief.sig !== sig,
    writeBrief,
    autoBrief,
    drafts,
    draftBusy,
    signIn: async () => {
      await signInDemo();
      await loadAll();
      setSignedIn(true);
    },
    signOut: () => {
      signOutDemo();
      setSignedIn(false);
      setToast(null);
      setItems([]);
      setChanges({});
      setDrafts({});
      setAiBrief(null);
      try {
        sessionStorage.removeItem("wr-ai-brief");
      } catch {}
    },
    reload: loadAll,
    done: (id) => change(id, { status: "done", until: undefined, untilAt: undefined }, "Marked done"),
    reopen: (id) => change(id, { status: "open", until: undefined, untilAt: undefined }, "Item reopened"),
    assign: (id, who) => change(id, { assignee: who }, "Assigned to " + who),
    snooze: (id, label) =>
      change(id, { status: "snoozed", until: label, untilAt: snoozeUntil(label).toISOString() }, label === "1 hour" ? "Snoozed for 1 hour" : "Snoozed until " + label.toLowerCase().replace("monday", "Monday")),
    undo: () => {
      toast?.undo?.();
      setToast(null);
    },
    showToast: (m) => showToast(m),
    setPref: (k) => updatePrefs((p) => ({ ...p, [k]: !p[k] })),
    toggleSource: (s) => updatePrefs((p) => ({ ...p, off: p.off.includes(s) ? p.off.filter((x) => x !== s) : [...p.off, s] })),
    setTheme: (theme) => updatePrefs((p) => ({ ...p, theme })),
    markRead: (k) => updatePrefs((p) => (p.read.includes(k) ? p : { ...p, read: [...p.read, k] })),
    markAllRead: (keys) => updatePrefs((p) => ({ ...p, read: Array.from(new Set([...p.read, ...keys])) })),
    toggleSyncError: () => setSyncError((e) => !e),
    resetDemo: () => {
      setChanges({});
      setDrafts({});
      setSyncError(false);
      prefsTouched.current = false;
      setPrefs({ ...DEFAULT_PREFS });
      persist(resetUserData);
      showToast("Sample data reset");
    },
    makeDraft: async (id) => {
      const i = lists.all.find((x) => x.id === id);
      if (!i) return;
      setDraftBusy((b) => ({ ...b, [id]: true }));
      const res = await askAI({ kind: "draft", itemId: id });
      const d = res?.data as { kind?: string; text?: string } | undefined;
      const text = res?.status === 200 && d?.kind === "draft" && d.text ? d.text : null;
      const by = text ? "Written by Claude" : res?.status === 200 && d?.kind === "unavailable" ? "Template" : "Template (AI unavailable)";
      setDrafts((all) => ({ ...all, [id]: { text: text ?? fallbackDraft(i, ME), by } }));
      setDraftBusy((b) => ({ ...b, [id]: false }));
    },
  };

  return <C.Provider value={value}>{children}</C.Provider>;
}
