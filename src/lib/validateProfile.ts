export type ProfileField = "github" | "linkedin";

const GITHUB_HOSTS = new Set(["github.com", "www.github.com"]);
const LINKEDIN_HOST = /^(?:(?:www|m|[a-z]{2})\.)?linkedin\.com$/;
const GITHUB_USERNAME = /^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i;
const LINKEDIN_SLUG = /^(?:[a-z\d_-]|%[\da-f]{2}){3,100}$/i;
const GITHUB_RESERVED = new Set([
  "about", "account", "apps", "blog", "collections", "contact", "customer-stories", "dashboard",
  "enterprise", "events", "explore", "features", "issues", "join", "login", "logout", "marketplace",
  "new", "notifications", "orgs", "organizations", "pricing", "pulls", "search", "security",
  "settings", "signup", "site", "sponsors", "team", "topics", "trending",
]);

const EXAMPLES: Record<ProfileField, string> = {
  github: "https://github.com/your-username",
  linkedin: "https://www.linkedin.com/in/your-name",
};

function invalid(field: ProfileField, reason?: string) {
  const label = field === "github" ? "GitHub" : "LinkedIn";
  return { error: reason ?? `Enter a valid ${label} profile URL (for example, ${EXAMPLES[field]}).` };
}

export function validateProfileUrl(
  value: string,
  field: ProfileField,
): { url: string; error?: never } | { error: string; url?: never } {
  const input = value.trim();
  if (!input) return invalid(field);
  if (input.length > 2048 || /\s/.test(input)) return invalid(field);

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  } catch {
    return invalid(field);
  }

  const host = url.hostname.toLowerCase();
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.port) {
    return invalid(field);
  }

  const segments = url.pathname.split("/").filter(Boolean);

  if (field === "github") {
    if (!GITHUB_HOSTS.has(host)) return invalid(field);
    if (segments.length === 0) return invalid(field);
    if (segments.length > 1) {
      return invalid(field, "Enter your GitHub profile URL, not a repository or other page.");
    }
    const [username] = segments;
    if (!GITHUB_USERNAME.test(username) || GITHUB_RESERVED.has(username.toLowerCase())) {
      return invalid(field);
    }
    return { url: `https://github.com/${username}` };
  }

  if (!LINKEDIN_HOST.test(host)) return invalid(field);
  if (segments[0] && segments[0].toLowerCase() !== "in") {
    return invalid(field, "Enter your personal LinkedIn profile URL (it contains /in/).");
  }
  if (segments.length !== 2 || !LINKEDIN_SLUG.test(segments[1])) return invalid(field);
  return { url: `https://www.linkedin.com/in/${segments[1]}/` };
}
