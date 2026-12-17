"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { buildNotes, initials } from "@/lib/logic";
import { ME } from "@/lib/sample";
import { useWork } from "@/lib/store";
import { Icon, type IconName } from "./ui";

const NAV: [string, string, IconName][] = [
  ["/dashboard", "Home", "home"],
  ["/feed", "Priority feed", "list"],
  ["/search", "Search", "search"],
  ["/notifications", "Notifications", "bell"],
];
const SETTINGS: [string, string, IconName] = ["/settings", "Settings", "gear"];

export default function Shell({ children }: { children: ReactNode }) {
  const w = useWork();
  const path = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (w.ready && !w.signedIn) router.replace("/login");
  }, [w.ready, w.signedIn, router]);

  if (!w.ready || !w.signedIn) return <div className="loading">Loading WorkRadar…</div>;

  const cur = path.startsWith("/items") || path.startsWith("/source") || path.startsWith("/feed")
    ? "/feed"
    : [...NAV.map((n) => n[0]), "/settings", "/profile"].find((p) => path.startsWith(p)) ?? "/dashboard";
  const unread = buildNotes(w.lists, w.prefs).filter((n) => !w.prefs.read.includes(n.k)).length;

  const navItem = ([href, label, ic]: [string, string, IconName]) => (
    <Link key={href} href={href} className={cur === href ? "on" : ""} aria-current={cur === href ? "page" : undefined}>
      <Icon k={ic} />
      <span>{label}</span>
      {href === "/notifications" && unread > 0 && <em>{unread}</em>}
    </Link>
  );
  const brand = (
    <Link className="brand" href="/dashboard">
      <span className="logo">
        <Icon k="radar" n={20} />
      </span>
      WorkRadar
    </Link>
  );
  const logout = () => {
    w.signOut();
    router.push("/login");
  };

  return (
    <div className="app">
      <aside className="side">
        {brand}
        <nav aria-label="Main">
          {NAV.map(navItem)}
          {navItem(SETTINGS)}
        </nav>
        <div className="foot">
          <Link className={`me ${cur === "/profile" ? "on" : ""}`} href="/profile">
            <span className="avatar solid">{initials(ME)}</span>
            <span>
              <b>{ME}</b>
              <small>View profile</small>
            </span>
          </Link>
          <button className="logout" onClick={logout}>
            <Icon k="out" n={17} /> Log out
          </button>
        </div>
      </aside>
      <div className="top">
        {brand}
        <div>
          <Link className="iconbtn" href="/notifications" aria-label="Notifications">
            <Icon k="bell" />
            {unread > 0 && <em>{unread}</em>}
          </Link>
          <Link className="avatar solid" href="/profile" aria-label="Profile">
            {initials(ME)}
          </Link>
        </div>
      </div>
      <main>
        {w.offline && (
          <div className="alert" role="alert">
            <span>
              <b>Could not reach the database.</b> You are seeing built-in sample data, and your changes will not be saved.
            </span>
            <button className="btn pri" onClick={() => w.reload()}>
              Try again
            </button>
          </div>
        )}
        {w.syncError && (
          <div className="alert" role="alert">
            <span>
              <b>Email did not sync.</b> Email-only items are hidden and rankings may be incomplete.
            </span>
            <button className="btn pri" onClick={w.toggleSyncError}>
              Retry sync
            </button>
          </div>
        )}
        {children}
      </main>
      <nav className="tabs" aria-label="Main">
        {NAV.map(navItem)}
      </nav>
      {w.toast && (
        <div className="toast" role="status">
          <span>{w.toast.msg}</span>
          {w.toast.undo && <button onClick={w.undo}>Undo</button>}
        </div>
      )}
    </div>
  );
}
