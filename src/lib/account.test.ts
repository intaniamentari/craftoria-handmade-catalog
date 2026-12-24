import { describe, expect, it } from "vitest";
import { formatWhatsapp, normalizeWhatsapp, parseProfile, passwordErrors, SESSION_HOURS, signInExpired } from "./account";

const form = (entries: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
};

describe("account", () => {
  it("stores WhatsApp numbers in one form however they are typed", () => {
    for (const typed of ["0812-3456-7890", "+62 812 3456 7890", "812 3456 7890", "6281234567890"])
      expect(normalizeWhatsapp(typed)).toBe("6281234567890");
    expect(formatWhatsapp("6281234567890")).toBe("0812-3456-7890");
  });

  it("checks the profile like the database does", () => {
    expect(parseProfile(form({ business_name: "  Rajut Indah ", whatsapp: "0812-3456-7890" }))).toMatchObject({
      data: { business_name: "Rajut Indah", whatsapp: "6281234567890" },
      errors: {},
    });
    expect(parseProfile(form({ business_name: " ", whatsapp: "0812" })).errors).toEqual({
      business_name: "Wajib diisi.",
      whatsapp: "Nomor tidak valid. Contoh: 0812-3456-7890.",
    });
  });

  it("asks for a long enough password, typed twice the same", () => {
    expect(passwordErrors("", "")).toEqual({ password: "Wajib diisi." });
    expect(passwordErrors("pendek", "pendek")).toEqual({ password: "Minimal 8 karakter." });
    expect(passwordErrors("panjang sekali", "panjang sekal")).toEqual({ password_repeat: "Kata sandi tidak sama." });
    expect(passwordErrors("panjang sekali", "panjang sekali")).toEqual({});
  });
});

describe("signInExpired", () => {
  const signedIn = 1_000_000;
  const limit = SESSION_HOURS * 60 * 60;
  it("asks to sign in again only after the time limit", () => {
    expect(signInExpired([{ method: "password", timestamp: signedIn }], signedIn + limit)).toBe(false);
    expect(signInExpired([{ method: "password", timestamp: signedIn }], signedIn + limit + 1)).toBe(true);
  });
  it("uses the newest sign-in and ignores tokens without times", () => {
    expect(signInExpired([{ timestamp: signedIn - limit }, { timestamp: signedIn }], signedIn + 60)).toBe(false);
    expect(signInExpired(["password"], signedIn + limit * 2)).toBe(false);
    expect(signInExpired(undefined, signedIn)).toBe(false);
  });
});
