import "server-only";
import { Resend } from "resend";

interface NotifyPayload {
  registrationId: string;
  firstName: string;
  lastName: string;
  age: string;
  phone: string;
  email: string;
  universityEmail: string;
  school: string;
  levelOfStudy: string;
  otherLevelOfStudy: string | null;
  country: string;
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function renderRow(label: string, value: string | null): string {
  if (!value) return "";
  return `<tr><td style="padding:4px 12px 4px 0;font-weight:600;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td><td style="padding:4px 0;">${escapeHtml(value)}</td></tr>`;
}

function renderSummaryTable(payload: NotifyPayload): string {
  const levelOfStudy =
    payload.levelOfStudy === "Other" && payload.otherLevelOfStudy
      ? `Other: ${payload.otherLevelOfStudy}`
      : payload.levelOfStudy;

  return `
    <table cellpadding="0" cellspacing="0">
      ${renderRow("First Name", payload.firstName)}
      ${renderRow("Last Name", payload.lastName)}
      ${renderRow("Age", payload.age)}
      ${renderRow("Phone", payload.phone)}
      ${renderRow("Email", payload.email)}
      ${renderRow("University Email", payload.universityEmail)}
      ${renderRow("School", payload.school)}
      ${renderRow("Level of Study", levelOfStudy)}
      ${renderRow("Country of Residence", payload.country)}
    </table>
  `;
}

const HACKER_MESSAGE_TEMPLATE_HTML = `
  <p>Hi there,</p>
  <p>Thank you for registering for RevolutionUC 2027! We have successfully received your registration.</p>
  <p>We'll send additional event details and next steps as the hackathon approaches.</p>
  <p>If you have any immediate questions, feel free to reply directly to this email or contact info@revolutionuc.com.</p>
  <p>Thanks for registering, and we can't wait to hack with you!</p>
  <p>
    Best regards,<br />
    The RevolutionUC Team<br />
    University of Cincinnati<br />
    info@revolutionuc.com
  </p>
`;

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return String(error);
}

export function missingHackerNotificationConfig(): string[] {
  const missing: string[] = [];
  if (!process.env.RESEND_API_KEY) missing.push("RESEND_API_KEY");
  if (!process.env.HACKER_FROM_EMAIL && !process.env.RESEND_FROM_EMAIL) {
    missing.push("HACKER_FROM_EMAIL (or RESEND_FROM_EMAIL)");
  }
  return missing;
}

function logNotificationFailure(payload: NotifyPayload, failures: string[]) {
  console.error("[hacker-registration-notification-failed]", {
    registrationId: payload.registrationId,
    failures,
  });
}

async function addToHackerSegment(
  resend: Resend,
  payload: NotifyPayload,
  segmentId: string,
): Promise<string | null> {
  const created = await resend.contacts
    .create({
      email: payload.email,
      firstName: payload.firstName,
      lastName: payload.lastName,
      segments: [{ id: segmentId }],
    })
    .catch(() => null);
  if (created && !created.error) return null;

  try {
    const added = await resend.contacts.segments.add({ email: payload.email, segmentId });
    return added.error ? `Resend segment update failed: ${errorMessage(added.error)}` : null;
  } catch (error) {
    return `Resend segment update failed: ${errorMessage(error)}`;
  }
}

export async function notifyHackerRegistration(payload: NotifyPayload): Promise<void> {
  if (!process.env.RESEND_API_KEY) {
    logNotificationFailure(payload, ["Confirmation email not sent: RESEND_API_KEY is not configured"]);
    return;
  }
  const resend = new Resend(process.env.RESEND_API_KEY);
  const fromEmail = process.env.HACKER_FROM_EMAIL || process.env.RESEND_FROM_EMAIL;
  const segmentId = process.env.HACKER_SEGMENT_ID;

  const [emailResult, segmentFailure] = await Promise.all([
    fromEmail
      ? resend.emails
          .send(
            {
              from: fromEmail,
              to: payload.email,
              subject: "Registration confirmed for RevolutionUC 2027!",
              html: `${HACKER_MESSAGE_TEMPLATE_HTML}<h3>Your registration</h3>${renderSummaryTable(payload)}`,
            },
            { idempotencyKey: `hacker-registration-${payload.registrationId}` },
          )
          .then((result) =>
            result.error ? `Confirmation email failed: ${errorMessage(result.error)}` : null,
          )
          .catch((error: unknown) => `Confirmation email failed: ${errorMessage(error)}`)
      : Promise.resolve(
          "Confirmation email not sent: HACKER_FROM_EMAIL / RESEND_FROM_EMAIL is not configured",
        ),
    segmentId ? addToHackerSegment(resend, payload, segmentId) : Promise.resolve(null),
  ]);

  const failures = [emailResult, segmentFailure].filter((failure): failure is string => !!failure);
  if (failures.length > 0) logNotificationFailure(payload, failures);
}
