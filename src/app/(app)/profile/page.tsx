"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon, Page } from "@/components/ui";
import { initials } from "@/lib/logic";
import { ME, ME_EMAIL, ME_ROLE, TEAM } from "@/lib/sample";
import { useWork } from "@/lib/store";

export default function ProfilePage() {
  const w = useWork();
  const router = useRouter();
  return (
    <>
      <Page title="Profile" sub="Your account in this demo" />
      <div className="narrow stack">
        <section className="card profile">
          <span className="avatar big">{initials(ME)}</span>
          <h2>{ME}</h2>
          <p className="sub">{ME_ROLE}</p>
          <p className="sub">{ME_EMAIL}</p>
        </section>
        <section className="card">
          <h2>My team</h2>
          {TEAM.slice(1).map((n) => {
            const c = w.lists.open.filter((i) => i.assignee === n && i.type !== "Update").length;
            return (
              <div className="row" key={n}>
                <span className="avatar">{initials(n)}</span>
                <div className="grow">
                  <b>{n}</b>
                </div>
                <span className="sub">{c} open</span>
              </div>
            );
          })}
        </section>
        <section className="card">
          <Link className="menu" href="/settings">
            <Icon k="gear" /> Settings <Icon k="right" n={16} />
          </Link>
          <button
            className="menu danger"
            onClick={() => {
              w.signOut();
              router.push("/login");
            }}
          >
            <Icon k="out" /> Log out <Icon k="right" n={16} />
          </button>
        </section>
      </div>
    </>
  );
}
