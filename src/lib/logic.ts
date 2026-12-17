import type { Briefing, Change, Item, ItemView, Prefs, Source } from "./types";

export const BASE: Record<string, number> = { Incident: 40, Blocker: 30, Decision: 25, Request: 20, Review: 15, Update: 5 };
export const PRI: Record<string, number> = { P1: 30, P2: 15, P3: 5 };

export const age = (h: number) => (h >= 24 ? Math.round(h / 24) + (h < 48 ? " day" : " days") : h + " hours");
export const first = (n: string) => n.split(" ")[0];
export const initials = (n: string) => n.split(" ").map((w) => w[0]).join("");

const WEEKDAY = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short" });

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** "08:12" for today, "Wed 16:40" for earlier days. */
export function whenLabel(now: Date, dayOffset: number, time: string) {
  return dayOffset === 0 ? time : `${WEEKDAY(addDays(now, dayOffset))} ${time}`;
}

export function dueLabel(now: Date, offset: number | null): string | null {
  if (offset === null) return null;
  if (offset === 0) return "Today";
  if (offset === 1) return "Tomorrow";
  let d = addDays(now, offset);
  if (d.getDay() === 6) d = addDays(d, 2);
  if (d.getDay() === 0) d = addDays(d, 1);
  return WEEKDAY(d);
}

export function scoreParts(i: {
  type: string;
  priority: string;
  dueOffset: number | null;
  hoursBlocked: number;
  customerImpact: boolean;
}): [string, number][] {
  const p: [string, number][] = [
    [i.type, BASE[i.type]],
    [i.priority + " priority", PRI[i.priority]],
  ];
  if (i.dueOffset === 0) p.push(["Due today", 15]);
  if (i.dueOffset === 1) p.push(["Due tomorrow", 8]);
  if (i.hoursBlocked) p.push(["Blocked " + age(i.hoursBlocked), Math.min(15, Math.floor(i.hoursBlocked / 4))]);
  if (i.customerImpact) p.push(["Customer impact", 10]);
  return p;
}

export const totalScore = (parts: [string, number][]) => Math.min(100, parts.reduce((a, p) => a + p[1], 0));

export function toView(item: Item, change: Change | undefined, now: Date): ItemView {
  const parts = scoreParts(item);
  const messages = item.messages.map((m) => ({ ...m, when: whenLabel(now, m.dayOffset, m.time) }));
  const last = item.messages.reduce((a, m) => {
    const [h, mi] = m.time.split(":").map(Number);
    return Math.max(a, m.dayOffset * 1440 + h * 60 + mi);
  }, -Infinity);
  return {
    ...item,
    messages,
    status: change?.status ?? "open",
    assignee: change?.assignee ?? item.owner,
    until: change?.until ?? "",
    score: totalScore(parts),
    parts,
    dueLabel: dueLabel(now, item.dueOffset),
    sortKey: last,
    latestWhen: messages[messages.length - 1]?.when ?? "",
  };
}

export const reason = (i: ItemView) => i.parts.slice(1).map((p) => p[0]).join(" · ");
export const ranked = (l: ItemView[]) => l.slice().sort((a, b) => b.score - a.score);

export function buildLists(all: ItemView[]) {
  const open = all.filter((i) => i.status === "open");
  const attention = ranked(open.filter((i) => i.score >= 70));
  const blocked = open.filter((i) => i.type === "Blocker").sort((a, b) => b.hoursBlocked - a.hoursBlocked);
  const updates = all.filter((i) => i.type === "Update" && i.status !== "snoozed").sort((a, b) => b.sortKey - a.sortKey);
  const topWork = ranked(open.filter((i) => i.type !== "Update" && (i.dueOffset === 0 || i.priority === "P1"))).slice(0, 3);
  return { all, open, attention, blocked, updates, topWork };
}
export type Lists = ReturnType<typeof buildLists>;

export function ruleBrief(l: Lists): Briefing {
  const a = l.attention;
  const b = l.blocked;
  const bullets = a.slice(0, 3).map((i) => ({ text: `${i.title}. ${i.next}`, id: i.id }));
  if (b.length) bullets.push({ text: `${first(b[0].assignee)} has waited longest: ${age(b[0].hoursBlocked)} on ${b[0].waitingOn.toLowerCase()}.`, id: b[0].id });
  return {
    headline: a.length
      ? `${a.length} item${a.length > 1 ? "s" : ""} need you today and ${b.length} ${b.length === 1 ? "person is" : "people are"} blocked.`
      : "Nothing urgent is open right now.",
    bullets,
  };
}

export function fallbackDraft(i: ItemView, me: string) {
  return `Hi ${first(i.assignee)}, checking in on "${i.title}". ${i.next} Can you share where it stands by 2pm? Thanks, ${first(me)}`;
}

export interface Note {
  k: string;
  item?: ItemView;
  c: "crit" | "warn" | "good" | "";
  ic: "bell" | "clock" | "check" | "spark";
  t: string;
  d: string;
}

export function buildNotes(l: Lists, prefs: Prefs): Note[] {
  const out: Note[] = [];
  if (prefs.urgent) l.attention.filter((i) => i.type !== "Blocker").forEach((i) => out.push({ k: "u-" + i.id, item: i, c: "crit", ic: "bell", t: "Needs attention", d: i.title }));
  if (prefs.blockers) l.blocked.forEach((i) => out.push({ k: "b-" + i.id, item: i, c: "warn", ic: "clock", t: `${i.assignee} is blocked for ${age(i.hoursBlocked)}`, d: i.title }));
  if (prefs.updates) l.updates.filter((i) => i.status === "open").forEach((i) => out.push({ k: "n-" + i.id, item: i, c: "good", ic: "check", t: "Update at " + i.messages[i.messages.length - 1].time, d: i.title }));
  if (prefs.briefing) out.push({ k: "brief", c: "", ic: "spark", t: "Your daily briefing is ready", d: ruleBrief(l).headline });
  return out;
}

export const SNOOZE_OPTIONS = ["1 hour", "This afternoon", "Tomorrow 9am", "Next Monday"] as const;

export function snoozeUntil(label: string, now = new Date()): Date {
  const d = new Date(now);
  if (label === "1 hour") return new Date(now.getTime() + 3600_000);
  if (label === "This afternoon") {
    d.setHours(now.getHours() < 15 ? 15 : 17, 0, 0, 0);
    return d.getTime() > now.getTime() ? d : new Date(now.getTime() + 3600_000);
  }
  if (label === "Tomorrow 9am") {
    d.setDate(d.getDate() + 1);
    d.setHours(9, 0, 0, 0);
    return d;
  }
  const add = ((8 - d.getDay()) % 7) || 7;
  d.setDate(d.getDate() + add);
  d.setHours(9, 0, 0, 0);
  return d;
}

export function matches(all: ItemView[], q: string) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return ranked(
    all.filter((i) => {
      const h = [i.title, i.summary, i.type, i.assignee, i.waitingOn, i.id, i.priority, ...i.sources, ...i.messages.map((m) => m.text), ...i.messages.map((m) => m.author)].join(" ").toLowerCase();
      return words.every((w) => h.includes(w));
    }),
  );
}

export const FILTERS: Record<string, { label: string; pick: (l: Lists) => ItemView[] }> = {
  all: { label: "All open", pick: (l) => ranked(l.open) },
  attention: { label: "Needs attention", pick: (l) => l.attention },
  top: { label: "Top work", pick: (l) => l.topWork },
  blocked: { label: "Blocked", pick: (l) => l.blocked },
  reviews: { label: "Reviews and decisions", pick: (l) => ranked(l.open.filter((i) => i.type === "Review" || i.type === "Decision")) },
  updates: { label: "Updates", pick: (l) => l.updates },
  snoozed: { label: "Snoozed", pick: (l) => l.all.filter((i) => i.status === "snoozed") },
  done: { label: "Done", pick: (l) => l.all.filter((i) => i.status === "done") },
};

export type { Source };
