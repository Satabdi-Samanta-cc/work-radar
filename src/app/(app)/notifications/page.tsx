"use client";

import Link from "next/link";
import { Empty, Icon, Page, SrcLinks } from "@/components/ui";
import { buildNotes } from "@/lib/logic";
import { useWork } from "@/lib/store";

export default function NotificationsPage() {
  const w = useWork();
  const list = buildNotes(w.lists, w.prefs);
  const isRead = (k: string) => w.prefs.read.includes(k);
  const unread = list.filter((n) => !isRead(n.k)).length;

  return (
    <>
      <Page
        title="Notifications"
        sub={`${unread} unread`}
        extra={
          list.length ? (
            <button className="btn" onClick={() => w.markAllRead(list.map((n) => n.k))}>
              Mark all as read
            </button>
          ) : undefined
        }
      />
      {list.length ? (
        <section className="card feed">
          {list.map((n) => (
            <div className="row note" key={n.k}>
              <span className={`tile-ic ${n.c}`}>
                <Icon k={n.ic} />
              </span>
              <div className="grow">
                <Link className="title" href={n.item ? `/items/${n.item.id}` : "/dashboard"} onClick={() => w.markRead(n.k)}>
                  {n.t}
                </Link>
                <div className="meta">
                  <span>{n.d}</span>
                  {n.item && <SrcLinks item={n.item} />}
                </div>
              </div>
              {!isRead(n.k) && <span className="dot" aria-label="Unread" />}
            </div>
          ))}
        </section>
      ) : (
        <Empty title="No notifications" desc="Turn notification types on in Settings.">
          <Link className="btn pri" href="/settings">
            Open settings
          </Link>
        </Empty>
      )}
    </>
  );
}

