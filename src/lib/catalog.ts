/** The link part made from a business name: "Rajutan Sari" -> "rajutan-sari". Same rule as public.catalog_slug in SQL. */
export const catalogSlug = (businessName: string) =>
  businessName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** wa.me link with a ready message; the number is stored as 62812…. */
export const whatsappLink = (number: string, text: string) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

/** Items placed left to right into `count` columns (1st, 2nd, …, then back to the 1st), Pinterest style. */
export const toColumns = <T,>(items: T[], count: number) =>
  Array.from({ length: count }, (_, column) => items.filter((_, index) => index % count === column));
