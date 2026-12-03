export const CURRENCY = "SEK";
export const FREE_SHIPPING_THRESHOLD = 100000;
export const RESELLER_MINIMUM_SHIPPING_AMOUNT = 6900;

export function qualifiesForFreeShipping(subtotal: number) {
  return subtotal >= FREE_SHIPPING_THRESHOLD;
}

export const ALLOWED_COUNTRIES = ["SE", "NO", "DK", "FI"] as const;

export const SHIPPING_OPTIONS = [
  {
    name: "Standard shipping",
    amount: 6900,
    estimatedDays: {
      min: 3,
      max: 5,
    },
  },
] as const;

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat("sv-SE", {
    style: "currency",
    currency: CURRENCY,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
};
