"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { FeedbackProvider } from "./feedback";
import { Login } from "./login";
import { DemoNote, TabBar, TopNav } from "./nav";

/** Keeps the admin pages behind the password, and the navigation around them. */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"loading" | "in" | "out">("loading");
  const [demo, setDemo] = useState(false);

  const check = useCallback(() => {
    fetch("/api/admin/me")
      .then((r) => r.json())
      .then((me) =>
        startTransition(() => {
          setDemo(me.backend === "file");
          setState(me.admin ? "in" : "out");
        }),
      )
      .catch(() => setState("out"));
  }, []);
  useEffect(check, [check]);

  async function signOut() {
    await fetch("/api/admin/logout", { method: "POST" });
    setState("out");
  }

  if (state === "loading")
    return (
      <div className="mx-auto w-full max-w-[1320px] px-4 pt-6 lg:px-8" role="status" aria-label="جارٍ التحميل">
        <div className="skeleton h-14" />
        <div className="skeleton mt-6 h-[60dvh]" />
      </div>
    );
  if (state === "out") return <Login onDone={check} />;

  return (
    <FeedbackProvider>
      <div className="mx-auto w-full max-w-[1320px] px-4 lg:px-8">
        <TopNav onSignOut={signOut} />
        {demo && <DemoNote className="mt-4 hidden w-fit lg:flex" />}
        {children}
      </div>
      <TabBar demo={demo} />
    </FeedbackProvider>
  );
}
