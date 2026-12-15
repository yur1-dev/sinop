// Shared by the browser (to stop bad characters being typed) and the server (never trust the browser).
// Pure functions only: easy to test.

export type InputKind = "phone" | "digits" | "pin" | "decimal" | "tin";

const MAX: Record<InputKind, number> = { phone: 20, digits: 9, pin: 6, decimal: 12, tin: 20 };

/** Removes characters that can never be valid for this kind of field. Runs on every keystroke and paste. */
export function sanitize(kind: InputKind, raw: string): string {
  let v = raw;
  switch (kind) {
    case "phone": {
      v = v.replace(/[^0-9+()\-\s]/g, "").replace(/\s{2,}/g, " ");
      // a "+" is only allowed as the very first character
      v = v.replace(/(?!^)\+/g, "");
      break;
    }
    case "digits":
    case "pin":
      v = v.replace(/\D/g, "");
      break;
    case "tin":
      v = v.replace(/[^0-9-]/g, "");
      break;
    case "decimal": {
      v = v.replace(/[^0-9.]/g, "");
      const dot = v.indexOf(".");
      if (dot >= 0) v = v.slice(0, dot + 1) + v.slice(dot + 1).replace(/\./g, "").slice(0, 2); // one dot, 2 decimals
      break;
    }
  }
  return v.slice(0, MAX[kind]);
}

/** Digits only, for comparing phone numbers. */
const digitsOf = (s: string) => s.replace(/\D/g, "");

/**
 * Philippine phone numbers:
 *  mobile  09XX XXX XXXX, +63 9XX XXX XXXX, 639XXXXXXXXX
 *  landline  area code + number, e.g. (02) 8123 4567, 045 123 4567, or just 7 to 8 local digits
 */
export function isValidPhPhone(v: string): boolean {
  const s = v.trim();
  const d = digitsOf(s);
  if (!d) return false;
  if (s.startsWith("+")) return /^63\d{10}$/.test(d) && d[2] === "9" ? d.length === 12 : /^63\d{9,10}$/.test(d);
  if (d.startsWith("63")) return d.length >= 11 && d.length <= 12 && (d[2] === "9" ? d.length === 12 : true);
  if (d.startsWith("09")) return d.length === 11;
  if (d.startsWith("9") && d.length === 10) return true; // 9XX XXX XXXX without the 0
  if (d.startsWith("0")) return d.length >= 9 && d.length <= 11; // landline with area code
  return d.length >= 7 && d.length <= 8; // local landline
}

/** Returns a friendly message, or null when fine. An empty value is "fine" here; `required` handles that separately. */
export function validate(kind: InputKind, value: string): string | null {
  const v = value.trim();
  if (!v) return null;
  switch (kind) {
    case "phone":
      return isValidPhPhone(v) ? null : "Enter a Philippine number, like 0917 123 4567.";
    case "pin":
      return /^\d{4,6}$/.test(v) ? null : "A PIN is 4 to 6 digits.";
    case "tin":
      return /^\d{3}-?\d{3}-?\d{3}(-?\d{3,5})?$/.test(v) ? null : "A TIN looks like 123-456-789-000.";
    case "decimal":
      return /^\d+(\.\d{0,2})?$|^\.\d{1,2}$/.test(v) ? null : "Enter a number, like 150 or 150.50.";
    case "digits":
      return /^\d+$/.test(v) ? null : "Numbers only.";
  }
}
