// Hides the middle of phone numbers and email addresses in any text shown on screen.
const maskMiddle = (s: string, keepStart: number, keepEnd: number) =>
  s.length <= keepStart + keepEnd
    ? "*".repeat(s.length)
    : s.slice(0, keepStart) +
      "*".repeat(s.length - keepStart - keepEnd) +
      s.slice(s.length - keepEnd);

export const maskEmail = (email: string) => {
  const at = email.lastIndexOf("@");
  if (at < 1) return email;
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  const dot = domain.lastIndexOf(".");
  const host = dot > 0 ? domain.slice(0, dot) : domain;
  const tld = dot > 0 ? domain.slice(dot) : "";
  return maskMiddle(local, 1, 1) + "@" + maskMiddle(host, 1, 0) + tld;
};

// "9812345678" -> "98******78"
export const maskPhone = (national: string) => {
  const d = national.replace(/\D/g, "").slice(-10);
  return d.slice(0, 2) + "*".repeat(6) + d.slice(8);
};

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const PHONE = /(\+?977[\s-]?)?(9[678]\d[\s-]?\d{3}[\s-]?\d{4})(?!\d)/g;

// Use this on any text that comes from users (titles, descriptions, details, emails).
export const maskContacts = (text: unknown): string =>
  String(text ?? "")
    .replace(EMAIL, (m) => maskEmail(m))
    .replace(
      PHONE,
      (_m: string, prefix: string | undefined, national: string) =>
        `${prefix ?? ""}${maskPhone(national)}`,
    );
