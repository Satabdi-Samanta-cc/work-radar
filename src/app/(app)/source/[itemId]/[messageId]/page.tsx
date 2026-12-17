"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Icon, NotFound, Page } from "@/components/ui";
import { initials } from "@/lib/logic";
import { useWork } from "@/lib/store";

export default function SourcePage() {
  const { itemId, messageId } = useParams<{ itemId: string; messageId: string }>();
  const w = useWork();
  const i = w.lists.all.find((x) => x.id === itemId);
  const m = i?.messages.find((x) => x.id === messageId);
  if (!i || !m) return <NotFound />;
  const where = { Slack: "#checkout-team channel", Jira: i.id.toUpperCase() + " activity", GitHub: "Pull request activity", Email: "Subject: " + i.title }[m.source];

  return (
    <>
      <div>
        <Link className="link back" href={`/items/${i.id}`}>
          <Icon k="left" n={16} /> Back to item
        </Link>
      </div>
      <Page title={`Original in ${m.source}`} sub={where} />
      <section className="card message">
        <div className="row">
          <span className="avatar">{initials(m.author.split(" ").slice(0, 2).join(" "))}</span>
          <div className="grow">
            <b>{m.author}</b>
            <div className="meta">{m.when}</div>
            <p>{m.text}</p>
          </div>
        </div>
        <div className="urlbox">
          <code>{m.url}</code>
          <button className="btn" onClick={() => navigator.clipboard.writeText(m.url).then(() => w.showToast("Link copied"), () => w.showToast("Could not copy. Select the text and copy it."))}>
            Copy link
          </button>
        </div>
        <p className="sub">This is a sample message and a sample link. With live integrations, this button opens the real message in {m.source}.</p>
      </section>
    </>
  );
}
