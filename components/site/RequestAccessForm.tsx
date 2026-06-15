"use client";

import { useState, type FormEvent } from "react";
import clsx from "clsx";
import { Button } from "@/components/ui/Button";

export function RequestAccessForm({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setState("loading");
    setMsg("");
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setState("error");
        setMsg(data.error ?? "Something went wrong.");
        return;
      }
      setState("done");
    } catch {
      setState("error");
      setMsg("Network error. Try again.");
    }
  }

  if (state === "done") {
    return (
      <p className="text-sm text-positive">
        Request received. I will be in touch with an access key.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className={clsx("flex flex-col gap-2 sm:flex-row", compact ? "" : "mx-auto max-w-md")}>
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="you@company.com"
        className="flex-1 rounded-md border bg-surface px-3 py-2 text-sm text-ink placeholder:text-faint focus:outline-none focus:ring-1 focus:ring-accent"
      />
      <Button type="submit" disabled={state === "loading"} variant="primary" className="px-4 py-2 text-sm">
        {state === "loading" ? "Sending..." : "Request access"}
      </Button>
      {state === "error" ? <span className="self-center text-2xs text-negative">{msg}</span> : null}
    </form>
  );
}
