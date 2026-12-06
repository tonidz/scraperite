import type { ShopProduct } from "@/lib/shop-catalog";

export const control = "mt-1 block min-h-11 w-full rounded-xl border border-[#E2D9CF] bg-white px-3 py-2";
export const button = "inline-flex min-h-11 items-center justify-center self-end rounded-full brand-button px-4 py-2 text-sm font-bold";
export const neutralButton = "inline-flex min-h-11 items-center justify-center rounded-full border border-[#E2D9CF] bg-white px-4 py-2 text-sm font-semibold hover:bg-[#F6F3EF]";
export const panel = "min-w-0 space-y-4 rounded-[22px] border border-[#ECE4DB] bg-white p-4 sm:p-6";
export const muted = "text-sm text-[#5E554D]";
export const moneyInput = (amount: number) => String(amount / 100).replace(".", ",");

export function productSku(product?: ShopProduct) {
  return product?.metadata.sku || product?.metadata.SKU || product?.metadata.article_number || "";
}
