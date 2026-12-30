const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 5;

const ipHits = new Map<string, number[]>();

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function isRateLimited(ip: string): boolean {
  if (!ip || ip === "unknown") return false;
  const now = Date.now();
  const recent = (ipHits.get(ip) || []).filter(
    (ts) => now - ts < RATE_LIMIT_WINDOW_MS
  );
  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    ipHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return false;
}

const COLD_OUTREACH_PHRASES = [
  "we help teams",
  "we help companies",
  "we help businesses",
  "before emailing contacts",
  "from their crm",
  "check a list before",
  "catch invalid addresses",
  "email verification",
  "email list",
  "cold email",
  "lead generation",
  "seo services",
  "rank #1 on google",
  "first page of google",
  "guest post",
  "high da backlinks",
  "domain authority",
  "increase your traffic",
  "whatsapp marketing",
  "bulk sms",
  "crypto recovery",
  "casino",
  "viagra",
  "onlyfans",
];

export function isContactSpam(params: {
  honeypot?: string;
  formLoadedAt?: number;
  message: string;
  email: string;
  isCareer: boolean;
}): { isSpam: boolean; reason?: string } {
  const { honeypot, formLoadedAt, message, email, isCareer } = params;

  // 1. Honeypot trap: bots automatically fill hidden fields like "website"
  if (honeypot && honeypot.trim().length > 0) {
    return { isSpam: true, reason: "honeypot" };
  }

  // 2. Human timing check: reject instant bot submissions (< 1.5s)
  if (typeof formLoadedAt === "number" && formLoadedAt > 0) {
    const elapsed = Date.now() - formLoadedAt;
    if (elapsed >= 0 && elapsed < 1500) {
      return { isSpam: true, reason: "too-fast" };
    }
  }

  // Never block legitimate job applicants with marketing keyword filters
  if (isCareer) {
    return { isSpam: false };
  }

  const lowerMsg = message.toLowerCase();
  const lowerEmail = email.toLowerCase();

  // 3. Cold-sales / outreach pitch detection
  for (const phrase of COLD_OUTREACH_PHRASES) {
    if (lowerMsg.includes(phrase)) {
      return { isSpam: true, reason: "cold-outreach" };
    }
  }

  // 4. Excessive links in a short contact inquiry (2+ URLs)
  const urlMatches = message.match(/(https?:\/\/|www\.)\S+/gi) || [];
  if (urlMatches.length >= 2) {
    return { isSpam: true, reason: "multi-url" };
  }

  // 5. Known outreach/spammy sender keywords
  if (
    lowerEmail.includes("emailawesome") ||
    lowerEmail.includes("noreply") ||
    lowerEmail.includes("no-reply")
  ) {
    return { isSpam: true, reason: "outreach-domain" };
  }

  return { isSpam: false };
}

