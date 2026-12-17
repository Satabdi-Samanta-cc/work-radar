"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Empty, ItemRow, Page, SOURCE_LIST } from "@/components/ui";
import { FILTERS } from "@/lib/logic";
import { useWork } from "@/lib/store";

function Feed() {
  const { lists } = useWork();
  const params = useSearchParams();
  const router = useRouter();
  const view = params.get("view") && FILTERS[params.get("view")!] ? params.get("view")! : "all";
  const source = params.get("source") || "All";
  const list = FILTERS[view].pick(lists).filter((i) => source === "All" || i.sources.includes(source as never));

  const href = (v: string, s: string) => {
    const q = new URLSearchParams();
    if (v !== "all") q.set("view", v);
    if (s !== "All") q.set("source", s);
    const qs = q.toString();
    return "/feed" + (qs ? "?" + qs : "");
  };

  return (
    <>
      <Page
        title="Priority feed"
        sub="Ranked by score, highest first"
        extra={
          <select className="btn" aria-label="Filter by source" value={source} onChange={(e) => router.replace(href(view, e.target.value))}>
            {["All", ...SOURCE_LIST].map((s) => (
              <option key={s} value={s}>
                {s === "All" ? "All sources" : s}
              </option>
            ))}
          </select>
        }
      />
      <div className="chips" role="navigation" aria-label="Views">
        {Object.entries(FILTERS).map(([k, v]) => (
          <Link key={k} className={`chip ${view === k ? "on" : ""}`} href={href(k, source)} aria-current={view === k ? "true" : undefined}>
            {v.label}
          </Link>
        ))}
      </div>
      {list.length ? (
        <section className="card feed">
          {list.map((i) => (
            <ItemRow key={i.id} item={i} withActions />
          ))}
        </section>
      ) : (
        <Empty title="Nothing needs you here" desc="No items match this view.">
          <Link className="btn pri" href="/feed">
            Show all open items
          </Link>
        </Empty>
      )}
    </>
  );
}

export default function FeedPage() {
  return (
    <Suspense fallback={null}>
      <Feed />
    </Suspense>
  );
}
