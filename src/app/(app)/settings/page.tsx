"use client";

import { Page, SOURCE_LIST } from "@/components/ui";
import { useWork } from "@/lib/store";

function Switch({ on, onClick, label, hint }: { on: boolean; onClick: () => void; label: string; hint: string }) {
  return (
    <div className="setting">
      <div>
        <b>{label}</b>
        <div className="sub">{hint}</div>
      </div>
      <button className={`switch ${on ? "on" : ""}`} role="switch" aria-checked={on} aria-label={label} onClick={onClick}>
        <i />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const w = useWork();
  const p = w.prefs;
  return (
    <>
      <Page title="Settings" sub="Choose what you see and what you are told about" />
      <div className="narrow stack">
        <section className="card">
          <h2>Notifications</h2>
          <Switch on={p.urgent} onClick={() => w.setPref("urgent")} label="Urgent items" hint="Items scoring 70 or more" />
          <Switch on={p.blockers} onClick={() => w.setPref("blockers")} label="Blocked people" hint="When someone on the team is waiting" />
          <Switch on={p.briefing} onClick={() => w.setPref("briefing")} label="Daily briefing" hint="Once each morning" />
          <Switch on={p.updates} onClick={() => w.setPref("updates")} label="Team updates" hint="Finished work and releases" />
          <p className="sub">In this version, notifications show inside the app only.</p>
        </section>
        <section className="card">
          <h2>Connected sources</h2>
          {SOURCE_LIST.map((s) => (
            <Switch
              key={s}
              on={!p.off.includes(s)}
              onClick={() => w.toggleSource(s)}
              label={s}
              hint={p.off.includes(s) ? "Hidden from all lists" : w.syncError && s === "Email" ? "Last sync failed" : "Sample data, synced"}
            />
          ))}
        </section>
        <section className="card">
          <h2>Appearance</h2>
          <div className="chips">
            {(["system", "light", "dark"] as const).map((m) => (
              <button key={m} className={`chip ${p.theme === m ? "on" : ""}`} aria-pressed={p.theme === m} onClick={() => w.setTheme(m)}>
                {m[0].toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>
        </section>
        <section className="card">
          <h2>Demo tools</h2>
          <div className="actions">
            <button className="btn" onClick={w.toggleSyncError}>
              {w.syncError ? "Restore email sync" : "Simulate email sync error"}
            </button>
            <button className="btn" onClick={w.resetDemo}>
              Reset sample data
            </button>
          </div>
        </section>
      </div>
    </>
  );
}
