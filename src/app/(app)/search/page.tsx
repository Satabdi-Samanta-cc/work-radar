"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Empty, ItemRow, Page } from "@/components/ui";
import { matches } from "@/lib/logic";
import { useWork } from "@/lib/store";

function Search() {
  const { lists } = useWork();
  const initial = useSearchParams().get("q") ?? "";
  const [q, setQ] = useState(initial);

  const set = (v: string) => {
    setQ(v);
    const url = v.trim() ? `/search?q=${encodeURIComponent(v)}` : "/search";
    window.history.replaceState(null, "", url);
  };
  const found = q.trim() ? matches(lists.all, q) : [];

  return (
    <>
      <Page title="Search" sub="Slack, Jira, GitHub and email in one place" />
      <input className="searchbox" type="search" autoFocus placeholder="Search people, tickets or words" aria-label="Search" value={q} onChange={(e) => set(e.target.value)} />
      <div className="stack">
        {!q.trim() ? (
          <div className="chips">
            {["Blocker", "Ben", "refund", "GitHub", "P1"].map((x) => (
              <button key={x} className="chip" onClick={() => set(x)}>
                {x}
              </button>
            ))}
          </div>
        ) : found.length ? (
          <>
            <p className="sub">
              {found.length} result{found.length > 1 ? "s" : ""}
            </p>
            <section className="card feed">
              {found.map((i) => (
                <ItemRow key={i.id} item={i} />
              ))}
            </section>
          </>
        ) : (
          <Empty title={`No results for \u201C${q}\u201D`} desc="Try a person, a ticket ID or a word like refund.">
            <button className="btn pri" onClick={() => set("")}>
              Clear search
            </button>
          </Empty>
        )}
      </div>
    </>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={null}>
      <Search />
    </Suspense>
  );
}

