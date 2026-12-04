export class CheckoutCartError extends Error {}

export class CheckoutStockChanged extends Error {}

export type CheckoutPrice = { productId: string; priceId: string; amount: number };

export class CheckoutPricesChanged extends Error {
  constructor(public readonly prices: CheckoutPrice[]) {
    super("Varukorgens priser har uppdaterats.");
  }
}

export interface CheckoutItem {
  productId: string;
  priceId: string;
  quantity: number;
  expectedUnitAmount?: number;
}

export function parseCheckoutItems(input: unknown): CheckoutItem[] {
  if (!Array.isArray(input) || input.length === 0 || input.length > 100) {
    throw new CheckoutCartError("Välj mellan 1 och 100 artikelrader.");
  }

  const items = new Map<string, CheckoutItem>();
  for (const value of input) {
    if (!value || typeof value !== "object") {
      throw new CheckoutCartError("Varukorgen innehåller en ogiltig artikel.");
    }

    const { id, priceId, quantity, expectedUnitAmount } = value as Record<string, unknown>;
    if (
      typeof id !== "string" || !/^prod_[a-zA-Z0-9_]{1,128}$/.test(id) ||
      typeof priceId !== "string" || !/^price_[a-zA-Z0-9_]{1,128}$/.test(priceId) ||
      typeof quantity !== "number" || !Number.isSafeInteger(quantity) || quantity <= 0 ||
      (expectedUnitAmount !== undefined &&
        (typeof expectedUnitAmount !== "number" || !Number.isSafeInteger(expectedUnitAmount) || expectedUnitAmount < 0))
    ) {
      throw new CheckoutCartError("Varukorgen innehåller en ogiltig artikel.");
    }

    const previous = items.get(priceId);
    const total = quantity + (previous?.quantity ?? 0);
    if ((previous && (previous.productId !== id || previous.expectedUnitAmount !== expectedUnitAmount)) || !Number.isSafeInteger(total)) {
      throw new CheckoutCartError("Varukorgen innehåller motstridiga artikeluppgifter.");
    }

    items.set(priceId, { productId: id, priceId, quantity: total, expectedUnitAmount: typeof expectedUnitAmount === "number" ? expectedUnitAmount : undefined });
  }

  return Array.from(items.values());
}
