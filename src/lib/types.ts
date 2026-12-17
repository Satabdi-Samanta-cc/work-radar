export type ItemType = "Incident" | "Blocker" | "Decision" | "Request" | "Review" | "Update";
export type Priority = "P1" | "P2" | "P3";
export type Source = "Slack" | "Jira" | "GitHub" | "Email";
export type Status = "open" | "done" | "snoozed";

/** One original message. Day and time are relative to "today" so the demo never goes stale. */
export interface Message {
  id: string; // e.g. "m1"
  source: Source;
  author: string;
  dayOffset: number; // 0 = today, -1 = yesterday ...
  time: string; // "HH:MM"
  text: string;
  url: string; // sample example.com link
}

export interface Item {
  id: string;
  type: ItemType;
  title: string;
  owner: string;
  priority: Priority;
  dueOffset: number | null; // days from today; null = no date
  hoursBlocked: number;
  waitingOn: string;
  customerImpact: boolean;
  sources: Source[];
  summary: string;
  why: string;
  next: string;
  messages: Message[];
}

/** The visitor's own change to an item. */
export interface Change {
  status: Status;
  assignee?: string;
  until?: string; // label, e.g. "Tomorrow 9am"
  untilAt?: string; // ISO time
}

export interface Prefs {
  urgent: boolean;
  blockers: boolean;
  briefing: boolean;
  updates: boolean;
  theme: "system" | "light" | "dark";
  off: Source[];
  read: string[];
}

export interface ViewMessage extends Message {
  when: string; // "08:12" or "Wed 16:40"
}

export interface ItemView extends Omit<Item, "messages"> {
  messages: ViewMessage[];
  status: Status;
  assignee: string;
  until: string;
  score: number;
  parts: [string, number][];
  dueLabel: string | null;
  sortKey: number; // newest message, for ordering updates
  latestWhen: string;
}

export interface Briefing {
  headline: string;
  bullets: { text: string; id: string }[];
}
