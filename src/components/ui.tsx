"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { reason } from "@/lib/logic";
import { SOURCES, TEAM } from "@/lib/sample";
import { SNOOZE_OPTIONS } from "@/lib/logic";
import { useWork } from "@/lib/store";
import type { ItemView, Message } from "@/lib/types";

const PATHS: Record<string, string> = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  list: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  search: "M17.500 11a6.500 6.500 0 11-13 0 6.500 6.500 0 0113 0zM16 16l4 4",
  bell: "M6 16v-5a6 6 0 0112 0v5l1.500 2h-15zM10 21h4",
  gear: "M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4",
  out: "M10 4H5v16h5M14 8l4 4-4 4M9 12h9",
  clock: "M20 12a8 8 0 11-16 0 8 8 0 0116 0zM12 8v4l3 2",
  star: "M12 4l2.400 5 5.400.700-4 3.700 1 5.400-4.800-2.700-4.800 2.700 1-5.400-4-3.700 5.400-.700z",
  check: "M5 12.500l4.500 4.500L19 7.500",
  pulse: "M3 12h4l3-7 4 14 3-7h4",
  spark: "M12 4l1.800 6.200L20 12l-6.200 1.800L12 20l-1.800-6.200L4 12l6.200-1.800z",
  link: "M14 5h5v5M19 5l-8 8M17 14v5H5V7h5",
  radar: "M21 12a9 9 0 11-18 0 9 9 0 0118 0zM16 12a4 4 0 11-8 0 4 4 0 018 0zM12 12l6-6",
  left: "M15 6l-6 6 6 6",
  right: "M9 6l6 6-6 6",
};
export type IconName = keyof typeof PATHS;

export const Icon = ({ k, n = 20 }: { k: IconName; n?: number }) => (
  <svg width={n} height={n} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[k]} />
  </svg>
);

export const Page = ({ title, sub, extra }: { title: string; sub: ReactNode; extra?: ReactNode }) => (
  <header className="pagehead">
    <div>
      <h1>{title}</h1>
      <p className="sub">{sub}</p>
    </div>
    {extra}
  </header>
);

export const CardHead = ({ title, to }: { title: string; to?: string }) => (
  <div className="cardhead">
    <h2>{title}</h2>
    {to && (
      <Link className="link" href={to}>
        See all
      </Link>
    )}
  </div>
);

export const Empty = ({ title, desc, children, icon = "check" }: { title: string; desc: string; children?: ReactNode; icon?: IconName }) => (
  <div className="card state">
    <div className="ring">
      <Icon k={icon} n={30} />
    </div>
    <h2>{title}</h2>
    <p className="sub">{desc}</p>
    {children}
  </div>
);

export const NotFound = () => (
  <Empty title="We could not find that item" desc="It may have been removed, or its source is off or has not synced.">
    <Link className="btn pri" href="/feed">
      Back to priority feed
    </Link>
  </Empty>
);

export const ScoreBadge = ({ score }: { score: number }) => (
  <div className={`score ${score >= 70 ? "crit" : score >= 50 ? "warn" : ""}`} title="Priority score">
    {score}
  </div>
);

export const TypeTag = ({ type }: { type: string }) => (
  <span className={`tag ${type === "Incident" ? "crit" : type === "Blocker" ? "warn" : type === "Update" ? "good" : ""}`}>{type}</span>
);

/** Links to the newest original message in each source. */
export function SrcLinks({ item }: { item: ItemView }) {
  const { hiddenSource } = useWork();
  return (
    <>
      {item.sources
        .filter((s) => !hiddenSource(s))
        .map((s) => {
          const m = [...item.messages].reverse().find((x: Message) => x.source === s);
          if (!m) return null;
          return (
            <Link key={s} className="src" href={`/source/${item.id}/${m.id}`} title={`Open the original in ${s}`}>
              {s} <Icon k="link" n={12} />
            </Link>
          );
        })}
    </>
  );
}

export function Actions({ item }: { item: ItemView }) {
  const w = useWork();
  if (item.status !== "open")
    return (
      <div className="actions">
        <button className="btn" onClick={() => w.reopen(item.id)}>
          {item.status === "done" ? "Reopen" : "Wake now"}
        </button>
      </div>
    );
  return (
    <div className="actions">
      <button className="btn pri" onClick={() => w.done(item.id)}>
        Done
      </button>
      <select className="btn" value="" aria-label={`Assign ${item.title}`} onChange={(e) => e.target.value && w.assign(item.id, e.target.value)}>
        <option value="">Assign</option>
        {TEAM.map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
      <select className="btn" value="" aria-label={`Snooze ${item.title}`} onChange={(e) => e.target.value && w.snooze(item.id, e.target.value)}>
        <option value="">Snooze</option>
        {SNOOZE_OPTIONS.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}

export function ItemRow({ item, withActions }: { item: ItemView; withActions?: boolean }) {
  return (
    <div className={`row ${withActions ? "has-actions" : ""}`}>
      <ScoreBadge score={item.score} />
      <div className="grow">
        <Link className="title" href={`/items/${item.id}`}>
          {item.title}
        </Link>
        <div className="meta">
          <TypeTag type={item.type} />
          <span>{item.assignee}</span>
          <span>{reason(item)}</span>
          <SrcLinks item={item} />
          {item.status === "snoozed" && <span className="tag plain">Snoozed: {item.until}</span>}
          {item.status === "done" && <span className="tag good">Done</span>}
        </div>
      </div>
      {withActions && <Actions item={item} />}
    </div>
  );
}

export const SOURCE_LIST = SOURCES;
