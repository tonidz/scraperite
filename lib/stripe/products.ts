import { cache } from "react";
import { availableStock, listShopProducts, readShopProduct, shopPackageAmount, type ShopPackage, type ShopProduct } from "@/lib/shop-catalog";
import { CURRENCY } from "./config";

export interface StripeProduct {
  id: string
  name: string
  description: string | null
  images: string[]
  stockAvailable: number | null
  brandId?: string | null
  catalogNameEdited?: boolean
  catalogDescriptionEdited?: boolean
  defaultPrice: {
    id: string
    unitAmount: number
    saleReferenceAmount?: number
    currency: string
    label?: string | null
  } | null
  metadata: {
    [key: string]: string
  }
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  price?: number;
  image?: string;
  metadata?: {
    [key: string]: string;
  };
}

export interface ProductPackage {
  id: string;
  amount: number;
  saleReferenceAmount?: number;
  currency: string;
  label: string | null;
  taxBehavior?: "inclusive" | "exclusive";
}

function saleReferenceAmount(pack: ShopPackage) {
  const reference = pack.sale_reference_amount;
  return pack.sale_amount !== null && typeof reference === "number" && reference > pack.sale_amount
    ? reference : undefined;
}

function formatShopProduct(product: ShopProduct): StripeProduct {
  const pack = product.packages.find((option) => option.id === product.default_price_id && option.active);
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    images: product.images,
    stockAvailable: availableStock(product),
    brandId: product.brand_id,
    metadata: product.metadata,
    catalogNameEdited: product.imported_name === null || product.name !== product.imported_name,
    catalogDescriptionEdited: product.description !== product.imported_description,
    defaultPrice: pack ? {
      id: pack.id,
      unitAmount: shopPackageAmount(pack),
      saleReferenceAmount: saleReferenceAmount(pack),
      currency: CURRENCY.toLowerCase(),
      label: pack.label,
    } : null,
  };
}

export const getProducts = cache(async () => {
  return (await listShopProducts()).map(formatShopProduct);
});

export const getProduct = cache(async (id: string) => {
  if (!/^prod_[a-z0-9_]{1,128}$/i.test(id)) return null;
  const product = await readShopProduct(id);
  return product?.active ? formatShopProduct(product) : null;
});

export const getProductPackages = cache(async (product: StripeProduct): Promise<ProductPackage[]> => {
  const current = await readShopProduct(product.id);
  if (!current?.active) return [];
  const defaultId = current.default_price_id;
  return current.packages.filter((pack) => pack.active)
    .sort((a, b) => Number(b.id === defaultId) - Number(a.id === defaultId) || a.id.localeCompare(b.id))
    .map((pack) => ({
      id: pack.id,
      amount: shopPackageAmount(pack),
      saleReferenceAmount: saleReferenceAmount(pack),
      currency: CURRENCY.toLowerCase(),
      label: pack.label,
    }));
});
