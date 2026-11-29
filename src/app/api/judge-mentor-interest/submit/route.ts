import { NextResponse } from "next/server";
import { Resend } from "resend";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

interface NotifyPayload {
  fullName: string;
  email: string;
  linkedIn: string;
  phone: string;
  organization: string;
  jobTitle: string;
  expertiseAreas: string | null;
  roles: string | null;
  selectedRoles: string[];
  availability: string;
  specialRequirements: string | null;
  expectations: string | null;
  additionalInfo: string | null;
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
      ${renderRow("Full Name", payload.fullName)}
      ${renderRow("Email", payload.email)}
      ${renderRow("LinkedIn", payload.linkedIn)}
      ${renderRow("Phone", payload.phone)}
      ${renderRow("Organization", payload.organization)}
      ${renderRow("Job Title", payload.jobTitle)}
      ${renderRow("Expertise Areas", payload.expertiseAreas)}
      ${renderRow("Roles", payload.roles)}
      ${renderRow("In-Person Availability", payload.availability)}
      ${renderRow("Special Requirements", payload.specialRequirements)}
      ${renderRow("Expectations", payload.expectations)}
      ${renderRow("Additional Info", payload.additionalInfo)}
    </table>
  `;
}

function buildMessageTemplateHtml(interestPhrase: string, roleLabel: string, processWord: string): string {
  return `
    <p>Hello,</p>
    <p>Thank you for your interest in ${interestPhrase} this year's hackathon with RevolutionUC! We have successfully received your response from the ${roleLabel} Interest Form. We will review your details shortly and contact you to discuss the ${interestPhrase} ${processWord} and further details.</p>
    <p>If you have any immediate questions, feel free to contact info@revolutionuc.com.</p>
    <p>Thank you for your time and support. We appreciate your willingness to help make this event a success!</p>
    <p>
      Best regards,<br />
      The RevolutionUC Logistics Team<br />
      University of Cincinnati<br />
      info@revolutionuc.com
    </p>
  `;
}

export async function POST(request: Request) {
  const recipients = (process.env.JUDGE_MENTOR_NOTIFICATION_EMAILS ?? "")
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
    const json = await request.json();

    if (!json || typeof json !== "object" || Array.isArray(json)) {
      return NextResponse.json(
        { error: "Invalid submission" },
        { status: 400 }
      );
    }

    body = json;
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }

  // Validate required fields
  const requiredFields = [
    "fullName",
    "email",
    "linkedIn",
    "phone",
    "organization",
    "jobTitle",
    "expertiseAreas",
    "availability",
  ];

  for (const field of requiredFields) {
    const value = body[field];

    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.length > 2000
    ) {
      return NextResponse.json(
        { error: `Invalid field: ${field}` },
        { status: 400 }
      );
    }
  }

  // Validate optional fields
  for (const field of [
    "specialRequirements",
    "expectations",
    "additionalInfo",
    "otherRole",
  ]) {
    const value = body[field];

    if (
      value != null &&
      (typeof value !== "string" || value.length > 5000)
    ) {
      return NextResponse.json(
        { error: `Invalid field: ${field}` },
        { status: 400 }
      );
    }
  }

  // Validate email
  const email = (body.email as string).trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return NextResponse.json(
      { error: "Invalid email address" },
      { status: 400 }
    );
  }

  // Validate selected roles
  const allowedRoles = ["Judge", "Mentor", "Other"];

  if (
    !Array.isArray(body.selectedRoles) ||
    body.selectedRoles.length === 0 ||
    body.selectedRoles.length > 3 ||
    !body.selectedRoles.every(
      (role) => allowedRoles.includes(role)
    )
  ) {
    return NextResponse.json(
      { error: "Invalid selected roles" },
      { status: 400 }
    );
  }

  const selectedRoles = [...new Set<string>(body.selectedRoles)];

  // Derive the stored roles from validated selections. Free text may contain commas.
  const otherRole = typeof body.otherRole === "string" ? body.otherRole.trim() : "";
  const roles = selectedRoles
    .map((role) => role === "Other" && otherRole ? `Other: ${otherRole}` : role)
    .join(", ");

  const input = body as unknown as NotifyPayload;

  // Insert into Supabase
  const { data, error: dbError } = await supabaseAdmin
    .from("judge_mentor_interest")
    .insert({
      full_name: input.fullName.trim(),
      email,
      linkedin_url: input.linkedIn.trim(),
      phone: input.phone.trim(),
      organization: input.organization.trim(),
      job_title: input.jobTitle.trim(),
      expertise_areas: input.expertiseAreas,
      roles,
      availability: input.availability,
      special_requirements: input.specialRequirements || null,
      expectations: input.expectations || null,
      additional_info: input.additionalInfo || null,
    })
    .select()
    .single();

  if (dbError) {
    console.error("Database insertion failed:", dbError);

    if (dbError.code === "23505") {
      return NextResponse.json(
        { error: "Interest already submitted" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Submission failed" },
      { status: 500 }
    );
  }

  // Construct email payload using the saved record
  const payload: NotifyPayload = {
    fullName: data.full_name,
    email: data.email,
    linkedIn: data.linkedin_url,
    phone: data.phone,
    organization: data.organization,
    jobTitle: data.job_title,
    expertiseAreas: data.expertise_areas,
    roles: data.roles,
    selectedRoles,
    availability: data.availability,
    specialRequirements: data.special_requirements,
    expectations: data.expectations,
    additionalInfo: data.additional_info,
  };
  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const summaryTable = renderSummaryTable(payload);
    const [firstName, ...lastNameParts] = payload.fullName.trim().split(/\s+/);
    const lastName = lastNameParts.join(" ") || undefined;

    const isJudge = payload.selectedRoles.includes("Judge");
    const isMentor = payload.selectedRoles.includes("Mentor");

    const interestPhrase =
      isJudge && isMentor ? "judging and mentoring" : isMentor ? "mentoring" : "judging";
    const roleLabel = isJudge && isMentor ? "Judge/Mentor" : isMentor ? "Mentor" : "Judge";
    const processWord = isJudge && isMentor ? "processes" : "process";

    const segmentIds = [
      isJudge ? process.env.JUDGE_SEGMENT_ID : undefined,
      isMentor ? process.env.MENTOR_SEGMENT_ID : undefined,
    ].filter((id): id is string => Boolean(id));

    const fromEmail = process.env.JUDGE_MENTOR_FROM_EMAIL ?? process.env.RESEND_FROM_EMAIL!;

    const [internalResult, submitterResult, contactResult] = await Promise.allSettled([
      resend.emails.send({
        from: fromEmail,
        to: recipients,
        replyTo: payload.email,
        subject: `New Judge/Mentor Interest: ${payload.fullName}`,
        html: summaryTable,
      }),
      resend.emails.send({
        from: fromEmail,
        to: payload.email,
        subject: `Thanks for your interest in ${interestPhrase} at RevolutionUC!`,
        html: `${buildMessageTemplateHtml(interestPhrase, roleLabel, processWord)}<h3>Your submission</h3>${summaryTable}`,
      }),
      segmentIds.length > 0
        ? resend.contacts.create({
            email: payload.email,
            firstName,
            lastName,
            segments: segmentIds.map((id) => ({ id })),
          })
        : Promise.resolve(null),
    ]);

    const internalError =
      internalResult.status === "fulfilled" ? internalResult.value.error : internalResult.reason;
    const submitterError =
      submitterResult.status === "fulfilled" ? submitterResult.value.error : submitterResult.reason;

    if (contactResult.status === "rejected") {
      console.error("Failed to add judge/mentor to Resend segment", contactResult.reason);
    } else if (contactResult.value?.error) {
      console.error("Failed to add judge/mentor to Resend segment", contactResult.value.error);
    }

    if (internalError || submitterError) {
      console.error("Notification emails failed:", {
        internalError,
        submitterError,
      });
    }
  } catch (error) {
    console.error("Failed to send judge/mentor interest notification", error);
  }

  return NextResponse.json({ ok: true });
}
