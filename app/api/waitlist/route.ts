/**
 * Waitlist and access request capture. This is the demand signal. If Resend is
 * configured it forwards the request by email, otherwise it logs and accepts so
 * the form always works in the demo.
 */

import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

interface Body {
  email?: string;
  note?: string;
}

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const email = (body.email ?? "").trim();
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }

  const resendKey = process.env.RESEND_API_KEY;
  const notify = process.env.WAITLIST_NOTIFY_EMAIL;

  if (resendKey && notify) {
    try {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${resendKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: "Helm <onboarding@resend.dev>",
          to: notify,
          subject: `Helm access request from ${email}`,
          text: `${email}\n\n${body.note ?? ""}`,
        }),
      });
    } catch (err) {
      console.error("[waitlist] notification failed", err);
    }
  } else {
    console.log("[waitlist] access request:", email, body.note ?? "");
  }

  return NextResponse.json({ ok: true });
}
