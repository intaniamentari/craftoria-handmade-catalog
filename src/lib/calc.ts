export type PriceInput = {
  /** Yarn used, in rolls (gulung); may be part of a roll. */
  yarns: { amount: number; pricePerBall: number }[];
  materials: { amount: number; price: number }[];
  processingTime: number;
  hourRate: number;
  percentageProfit: number;
};

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** Price parts for the product form. The price is in whole rupiah, rounded up to the next Rp 100 (PRD section 3). */
export function priceBreakdown(input: PriceInput) {
  const yarn = sum(input.yarns.map((item) => item.amount * item.pricePerBall));
  const material = sum(input.materials.map((item) => item.amount * item.price));
  const labor = input.processingTime * input.hourRate;
  const cost = yarn + material + labor;
  // Rounding to a whole rupiah first stops a tiny decimal error from adding Rp 100.
  const rupiah = Math.round((cost * (100 + input.percentageProfit)) / 100);
  const price = Math.ceil(rupiah / 100) * 100;
  return { yarn, material, labor, profit: rupiah - cost, rounding: price - rupiah, price };
}

export const productPrice = (input: PriceInput) => priceBreakdown(input).price;

export type OrderTimeInput = {
  items: { processingTime: number; quantity: number }[];
  workHoursPerDay: number;
  /** YYYY-MM-DD */
  orderDate: string;
  /** YYYY-MM-DD */
  deadline?: string | null;
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Compares the products' work time with the deadline (PRD section 3). */
export function orderTime(input: OrderTimeInput) {
  const workHours = sum(input.items.map((item) => item.processingTime * item.quantity));
  // toFixed: 3 x 1.1 h at 1.1 h per day is 3.0000000000000004 days, which must not become 4.
  const daysNeeded = Math.ceil(Number((workHours / input.workHoursPerDay).toFixed(6)));
  if (!input.deadline) return { workHours, daysNeeded, result: null, daysDifference: null };

  // Date-only strings are parsed as UTC, so the difference is always whole days.
  const daysAvailable = (Date.parse(input.deadline) - Date.parse(input.orderDate)) / DAY_MS;
  const daysDifference = daysAvailable - daysNeeded;
  const result: "faster" | "fits" | "longer" =
    daysDifference > 0 ? "faster" : daysDifference < 0 ? "longer" : "fits";
  return { workHours, daysNeeded, result, daysDifference: Math.abs(daysDifference) };
}
