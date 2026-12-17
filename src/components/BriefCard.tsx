"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useWork } from "@/lib/store";
import { Icon } from "./ui";

export default function BriefCard() {
  const w = useWork();
  const { autoBrief, offline } = w;

  useEffect(() => {
    if (!offline) autoBrief();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offline]);

  return (
    <section className="hero" aria-busy={w.briefBusy}>
      <div className="kicker">
        <Icon k="spark" n={16} /> Daily briefing · {w.briefBy}
      </div>
      <h2>{w.brief.headline}</h2>
      <ol>
        {w.brief.bullets.map((b) => (
          <li key={b.id + b.text}>
            <Link href={`/items/${b.id}`}>{b.text}</Link>
          </li>
        ))}
      </ol>
      <div className="actions">
        <Link className="btn white" href="/feed">
          Review priority feed
        </Link>
        {w.briefBusy ? (
          <span>Claude is writing your briefing…</span>
        ) : (
          !w.offline && (
            <button className="btn ghost" onClick={() => w.writeBrief()}>
              {w.briefStale ? "Items changed. Update" : w.briefBy === "Written by Claude" ? "Rewrite" : "Write with Claude"}
            </button>
          )
        )}
      </div>
    </section>
  );
}
