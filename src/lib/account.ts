export const PASSWORD_MIN = 8;

/** Hours after signing in before the app asks for the password again, however active the user is. */
export const SESSION_HOURS = 12;

/** True when the last sign-in (the newest amr timestamp in the login token, in seconds) is older than SESSION_HOURS. */
export function signInExpired(amr: unknown, nowSeconds: number) {
  const times = Array.isArray(amr) ? amr.flatMap((entry) => (typeof entry?.timestamp === "number" ? [entry.timestamp] : [])) : [];
  return times.length > 0 && nowSeconds - Math.max(...times) > SESSION_HOURS * 60 * 60;
}

/** "0812-3456-7890", "+62 812 3456 7890" and "812..." all become "6281234567890". */
export function normalizeWhatsapp(raw: string) {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

/** Shows a stored number the way people write it: 0812-3456-7890. */
export const formatWhatsapp = (stored: string) => `0${stored.slice(2)}`.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export type Errors = Record<string, string>;

/** Business name and WhatsApp number, checked the same way as the database does. */
export function parseProfile(formData: FormData) {
  const businessName = String(formData.get("business_name") ?? "").trim();
  const rawWhatsapp = String(formData.get("whatsapp") ?? "");
  const whatsapp = normalizeWhatsapp(rawWhatsapp);
  const errors: Errors = {};
  if (!businessName) errors.business_name = "Wajib diisi.";
  else if (businessName.length > 100) errors.business_name = "Maksimal 100 huruf.";
  if (!rawWhatsapp.trim()) errors.whatsapp = "Wajib diisi.";
  else if (!/^62\d{8,13}$/.test(whatsapp)) errors.whatsapp = "Nomor tidak valid. Contoh: 0812-3456-7890.";
  return { values: { business_name: businessName, whatsapp: rawWhatsapp }, data: { business_name: businessName, whatsapp }, errors };
}

/** Errors for a new password and its repeat. */
export function passwordErrors(password: string, repeat: string, field = "password"): Errors {
  if (!password) return { [field]: "Wajib diisi." };
  if (password.length < PASSWORD_MIN) return { [field]: `Minimal ${PASSWORD_MIN} karakter.` };
  if (password !== repeat) return { [`${field}_repeat`]: "Kata sandi tidak sama." };
  return {};
}

/** Field messages for values that another user already has (from profile_conflicts). */
export const conflictErrors = (taken: string[] | null): Errors =>
  Object.fromEntries(
    (taken ?? []).map((field) => [field, field === "whatsapp" ? "Nomor WhatsApp sudah dipakai akun lain." : "Nama usaha sudah dipakai akun lain."]),
  );
