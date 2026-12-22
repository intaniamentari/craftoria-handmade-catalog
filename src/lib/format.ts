const number = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 });

export const formatNumber = (value: number) => number.format(value);
export const formatRupiah = (value: number) => `Rp ${number.format(value)}`;

/** A price as typed: digits only, grouped with commas ("30000" or "30,0000" become "30,000"). */
export const formatMoneyInput = (typed: string) => {
  const digits = typed.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
};
