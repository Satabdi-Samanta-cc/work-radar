"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui";
import { ME } from "@/lib/sample";
import { useWork } from "@/lib/store";

export default function LoginPage() {
  const w = useWork();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (w.ready && w.signedIn) router.replace("/dashboard");
  }, [w.ready, w.signedIn, router]);

  const login = async () => {
    setBusy(true);
    setError("");
    try {
      await w.signIn();
      router.push("/dashboard");
    } catch {
      setError("We could not log you in just now. Check your connection and try again.");
      setBusy(false);
    }
  };

  return (
    <div className="app" style={{ minHeight: "100vh" }}>
      <div className="login">
        <section className="card">
          <span className="logo">
            <Icon k="radar" n={28} />
          </span>
          <h1>WorkRadar</h1>
          <p className="sub">Know what matters today, what happened and who is blocked.</p>
          <button className="btn pri wide" disabled={!w.ready || busy} onClick={login}>
            {busy ? "Logging in…" : `Log in as ${ME}`}
          </button>
          {error && (
            <p className="sub" role="alert" style={{ color: "var(--crit)" }}>
              {error}
            </p>
          )}
          <p className="sub small">Demo account. No password is needed or collected.</p>
        </section>
      </div>
    </div>
  );
}
