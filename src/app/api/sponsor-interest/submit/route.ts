import { NextResponse } from "next/server";
import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

interface NotifyPayload {
  contactName: string;
  email: string;
  organisation: string;
  sponsorshipLevel: string;
  primaryGoal: string;
  sideEvents: string | null;
  expectations: string | null;
  additionalInfo: string | null;
  referral: string | null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderRow(label: string, value: string | null): string {
  if (!value) return "";
  return `<tr><td style="padding:4px 12px 4px 0;font-weight:600;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td><td style="padding:4px 0;">${escapeHtml(value)}</td></tr>`;
}

function renderSummaryTable(payload: NotifyPayload): string {
  return `
    <table cellpadding="0" cellspacing="0">
      ${renderRow("Contact Name", payload.contactName)}
      ${renderRow("Email", payload.email)}
      ${renderRow("Organisation", payload.organisation)}
      ${renderRow("Sponsorship Tier", payload.sponsorshipLevel)}
      ${renderRow("Primary Goal", payload.primaryGoal)}
      ${renderRow("Side Events", payload.sideEvents)}
      ${renderRow("Expectations", payload.expectations)}
      ${renderRow("Additional Info", payload.additionalInfo)}
      ${renderRow("Referral", payload.referral)}
    </table>
  `;
}

const SPONSOR_MESSAGE_TEMPLATE_HTML = `
  <p>Hi there,</p>
  <p>Thank you for your interest in sponsoring RevolutionUC! We have successfully received your response from the sponsor interest form.</p>
  <p>Our team is thrilled about the prospect of partnering with you to make this year's hackathon incredible. We will review your details shortly and contact you to discuss the best possible ways to align with your organization's goals.</p>
  <p>In the meantime, if you have any immediate questions, feel free to reply directly to this email or contact sponsor@revolutionuc.com</p>
  <p>Thank you for supporting the tech community!</p>
  <p>
    Best regards,<br />
    The RevolutionUC Sponsorship Team<br />
    University of Cincinnati<br />
    sponsor@revolutionuc.com
  </p>
`;

export async function POST(request: Request) {
  const recipients = (process.env.SPONSOR_NOTIFICATION_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);

  if (recipients.length === 0) {
    return NextResponse.json(
      { error: "No notification recipients configured" },
      { status: 500 },
    );
  }

  let body: Record<string, unknown>;
  try {
    const json: unknown = await request.json();
    if (!json || typeof json !== "object" || Array.isArray(json)) {
      return NextResponse.json({ error: "Invalid submission" }, { status: 400 });
    }
    body = json as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const requiredFields = ["contactName", "email", "organisation", "sponsorshipLevel", "primaryGoal"] as const;
  const required: Record<(typeof requiredFields)[number], string> = {
    contactName: "", email: "", organisation: "", sponsorshipLevel: "", primaryGoal: "",
  };
  for (const field of requiredFields) {
    const value = body[field];
    if (typeof value !== "string" || !value.trim() || value.length > 2000) {
      return NextResponse.json({ error: `Invalid field: ${field}` }, { status: 400 });
    }
    required[field] = value.trim();
  }

  const optionalFields = ["sideEvents", "additionalInfo"] as const;
  const optional: Record<(typeof optionalFields)[number], string | null> = {
    sideEvents: null, additionalInfo: null,
  };
  for (const field of optionalFields) {
    const value = body[field];
    if (value != null && (typeof value !== "string" || value.length > 5000)) {
      return NextResponse.json({ error: `Invalid field: ${field}` }, { status: 400 });
    }
    optional[field] = typeof value === "string" ? value.trim() || null : null;
  }

  const email = required.email.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }

  const { data, error: dbError } = await supabaseAdmin
    .from("sponsor_interest")
    .insert({
      contact_name: required.contactName,
      email,
      organisation: required.organisation,
      sponsorship_level: required.sponsorshipLevel,
      primary_goal: required.primaryGoal,
      side_events: optional.sideEvents,
      additional_info: optional.additionalInfo,
    })
    .select("contact_name,email,organisation,sponsorship_level,primary_goal,side_events,additional_info")
    .single();

  if (dbError) {
    console.error("Sponsor interest insertion failed", dbError);
    return NextResponse.json(
      { error: dbError.code === "23505" ? "Interest already submitted" : "Submission failed" },
      { status: dbError.code === "23505" ? 409 : 500 },
    );
  }

  const payload: NotifyPayload = {
    contactName: data.contact_name,
    email: data.email,
    organisation: data.organisation,
    sponsorshipLevel: data.sponsorship_level,
    primaryGoal: data.primary_goal,
    sideEvents: data.side_events,
    additionalInfo: data.additional_info,
    expectations: null,
    referral: null,
  };
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const summaryTable = renderSummaryTable(payload);

    const [internalResult, sponsorResult] = await Promise.allSettled([
      resend.emails.send({
        from: process.env.RESEND_FROM_EMAIL!,
        to: recipients,
        replyTo: payload.email,
        subject: `New Sponsor Interest: ${payload.organisation}`,
        html: summaryTable,
      }),
      resend.emails.send({
        from: process.env.RESEND_FROM_EMAIL!,
        to: payload.email,
        subject: "Thanks for your interest in sponsoring RevolutionUC!",
        html: `${SPONSOR_MESSAGE_TEMPLATE_HTML}<h3>Your submission</h3>${summaryTable}`,
      }),
    ]);

    const internalError =
      internalResult.status === "fulfilled" ? internalResult.value.error : internalResult.reason;
    const sponsorError =
      sponsorResult.status === "fulfilled" ? sponsorResult.value.error : sponsorResult.reason;

    if (internalError || sponsorError) {
      console.error("Sponsor interest notification emails failed", { internalError, sponsorError });
    }
  } catch (error) {
    console.error("Failed to send sponsor interest notification", error);
  }

  return NextResponse.json({ ok: true });
}
