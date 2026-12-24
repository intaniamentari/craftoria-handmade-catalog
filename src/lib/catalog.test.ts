import { describe, expect, it } from "vitest";
import { catalogSlug, toColumns, whatsappLink } from "./catalog";

describe("catalog", () => {
  it("makes the link part from the business name", () => {
    expect(catalogSlug("Rajutan Sari")).toBe("rajutan-sari");
    expect(catalogSlug("  Toko Rajut & Co. 2 ")).toBe("toko-rajut-co-2");
  });

  it("opens WhatsApp with the message filled in", () => {
    expect(whatsappLink("6281234567890", "Halo, saya mau pesan Pouch (Rp 45.000)")).toBe(
      "https://wa.me/6281234567890?text=Halo%2C%20saya%20mau%20pesan%20Pouch%20(Rp%2045.000)",
    );
  });

  it("places items left to right into the columns", () => {
    expect(toColumns([1, 2, 3, 4, 5], 2)).toEqual([[1, 3, 5], [2, 4]]);
    expect(toColumns([1, 2], 4)).toEqual([[1], [2], [], []]);
  });
});
