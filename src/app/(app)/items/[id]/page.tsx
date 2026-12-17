"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Actions, Icon, NotFound, TypeTag } from "@/components/ui";
import { useWork } from "@/lib/store";

export default function ItemPage() {
  const { id } = useParams<{ id: string }>();
  const w = useWork();
  const i = w.lists.all.find((x) => x.id === id);
  if (!i) return <NotFound />;
  const d = w.drafts[id];

  return (
    <>
      <div>
        <Link className="link back" href="/feed">
          <Icon k="left" n={16} /> Priority feed
        </Link>
      </div>
      <header className="hero">
        <div className="kicker">
          <TypeTag type={i.type} /> {i.id.toUpperCase()} · Score {i.score}
        </div>
        <h1>{i.title}</h1>
        <div>
          {i.status === "open" ? "Open" : i.status === "done" ? "Done" : "Snoozed: " + i.until} · Assigned to {i.assignee}
        </div>
        <Actions item={i} />
      </header>
      <div className="detail">
        <div className="stack">
          <section className="card">
            <h3>Summary</h3>
            <p>{i.summary}</p>
            <h3>Why it matters</h3>
            <p>{i.why}</p>
            <h3>Suggested next step</h3>
            <p>{i.next}</p>
            {w.draftBusy[id] ? (
              <p className="sub">Writing a draft…</p>
            ) : d ? (
              <div className="draft">
                <div className="kicker">
                  <Icon k="spark" n={14} /> {d.by}
                </div>
                {d.text}
                <div>
                  <button
                    className="btn pri"
                    onClick={() => navigator.clipboard.writeText(d.text).then(() => w.showToast("Message copied"), () => w.showToast("Could not copy. Select the text and copy it."))}
                  >
                    Copy message
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <button className="btn" onClick={() => w.makeDraft(id)}>
                  Draft a follow-up message
                </button>
              </div>
            )}
          </section>
          <section className="card">
            <h2>Original messages</h2>
            {i.messages.map((m) => (
              <div className="row" key={m.id}>
                <span className="tile-ic sm">{m.source[0]}</span>
                <div className="grow">
                  <div>{m.text}</div>
                  <div className="meta">
                    <span>
                      {m.author} · {m.when}
                    </span>
                  </div>
                </div>
                <Link className="btn open" href={`/source/${i.id}/${m.id}`}>
                  Open in {m.source} <Icon k="link" n={14} />
                </Link>
              </div>
            ))}
          </section>
        </div>
        <div className="stack">
          <section className="card">
            <h2>Why it ranks {i.score}</h2>
            {i.parts.map(([label, pts]) => (
              <div className="factor" key={label}>
                <div className="kv">
                  <span>{label}</span>
                  <b>+{pts}</b>
                </div>
                <i style={{ width: `${Math.min(100, (pts / 40) * 100)}%` }} />
              </div>
            ))}
          </section>
          <section className="card">
            <h2>Details</h2>
            <div className="kv">
              <span>Due</span>
              <span>{i.dueLabel || "No date"}</span>
            </div>
            <div className="kv">
              <span>Waiting on</span>
              <span>{i.waitingOn || "Nothing"}</span>
            </div>
            <div className="kv">
              <span>Sources</span>
              <span>{i.sources.join(", ")}</span>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
