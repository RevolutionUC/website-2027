export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { missingHackerNotificationConfig } = await import("@/lib/notifications/hackerInterest");
  const missing = missingHackerNotificationConfig();
  if (missing.length > 0) {
    console.error(
      `[hacker-registration-config] Missing environment variables: ${missing.join(", ")}. ` +
        "Registrations will still be saved, but confirmation emails will not be sent.",
    );
  }
}
