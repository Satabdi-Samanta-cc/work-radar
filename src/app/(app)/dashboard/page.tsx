"use client";

import Link from "next/link";
import BriefCard from "@/components/BriefCard";
import { CardHead, Icon, ItemRow, Page, SrcLinks, type IconName } from "@/components/ui";
import { age, first, initials } from "@/lib/logic";
import { ME } from "@/lib/sample";
import { useWork } from "@/lib/store";

function Tile({ n, label, to, c, ic }: { n: number; label: string; to: string; c: string; ic: IconName }) {
  return (
    <Link className="card stat" href={to}>
      <span className={`tile-ic ${c}`}>
        <Icon k={ic} n={22} />
      </span>
      <span>
        <b>{n}</b>
        <small>{label}</small>
      </span>
    </Link>
  );
}

export default function Dashboard() {
  const { lists: l } = useWork();
  const now = new Date();
  const h = now.getHours();
  const greet = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const date = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <Page
        title={`${greet}, ${first(ME)}`}
        sub={`${date} · Checkout team`}
        extra={
          <Link className="fakesearch" href="/search">
            <Icon k="search" n={17} /> Search work, people, tickets
          </Link>
        }
      />
      <BriefCard />
      <div className="tiles">
        <Tile n={l.attention.length} label="Need attention" to="/feed?view=attention" c="crit" ic="bell" />
        <Tile n={l.blocked.length} label="People blocked" to="/feed?view=blocked" c="warn" ic="clock" />
        <Tile n={l.topWork.length} label="Top work today" to="/feed?view=top" c="" ic="star" />
        <Tile n={l.updates.length} label="Updates today" to="/feed?view=updates" c="good" ic="pulse" />
      </div>
      <div className="cols">
        <div className="stack">
          <section className="card">
            <CardHead title="Needs attention now" to="/feed?view=attention" />
            {l.attention.length ? l.attention.map((i) => <ItemRow key={i.id} item={i} />) : <p className="sub">All clear. Nothing urgent is open.</p>}
          </section>
          <section className="card">
            <CardHead title="Top work today" to="/feed?view=top" />
            {l.topWork.length ? l.topWork.map((i) => <ItemRow key={i.id} item={i} />) : <p className="sub">No top work left for today.</p>}
          </section>
        </div>
        <div className="stack">
          <section className="card people">
            <CardHead title="Who is blocked" to="/feed?view=blocked" />
            {l.blocked.length ? (
              l.blocked.map((i) => (
                <div className="row" key={i.id}>
                  <span className="avatar warn">{initials(i.assignee)}</span>
                  <div className="grow">
                    <Link className="title" href={`/items/${i.id}`}>
                      {i.assignee}
                    </Link>
                    <div className="meta">
                      <span>Waiting on {i.waitingOn}</span>
                      <SrcLinks item={i} />
                    </div>
                  </div>
                  <b className="wait">{age(i.hoursBlocked)}</b>
                </div>
              ))
            ) : (
              <p className="sub">Nobody is blocked.</p>
            )}
          </section>
          <section className="card">
            <CardHead title="What happened today" to="/feed?view=updates" />
            {l.updates.length ? (
              l.updates.map((i) => (
                <div className="row" key={i.id}>
                  <span className="tile-ic good sm">
                    <Icon k="check" n={15} />
                  </span>
                  <div className="grow">
                    <Link className="title" href={`/items/${i.id}`}>
                      {i.title}
                    </Link>
                    <div className="meta">
                      <span>
                        {first(i.owner)} · {i.latestWhen}
                      </span>
                      <SrcLinks item={i} />
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="sub">No updates yet today.</p>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
