import { createHash } from "node:crypto";
import { retailProducts } from "@/lib/catalog";
import { listProductBrands } from "@/lib/product-brands";
import { getProducts } from "@/lib/stripe/products";
import { canonicalOrigin, isIndexableHost, productSeoDefaults, publicPageUrl } from "@/lib/storefront-seo";

export const dynamic = "force-dynamic";

function xmlText(value: string) {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function publicImage(value: string) {
  try {
    const url = new URL(value, canonicalOrigin());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export async function GET() {
  if (!await isIndexableHost()) return new Response(null, { status: 404 });

  const [products, brands] = await Promise.all([getProducts(), listProductBrands()]);
  const brandNames = new Map(brands.map(({ id, name }) => [id, name]));
  const items = retailProducts(products).flatMap((product) => {
    const image = publicImage(product.images[0] ?? "");
    if (!product.images[0] || !image || product.defaultPrice.unitAmount <= 0) return [];

    const id = product.id.length <= 50 ? product.id : createHash("sha256").update(product.id).digest("hex").slice(0, 50);
    const { gtin, mpn } = product.metadata;
    const attributes = {
      id,
      title: product.name.slice(0, 150),
      description: productSeoDefaults("sv", product).description,
      link: publicPageUrl("sv", `/products/${product.id}`),
      image_link: image,
      condition: "new",
      availability: product.stockAvailable === null || product.stockAvailable > 0 ? "in_stock" : "out_of_stock",
      price: `${(product.defaultPrice.unitAmount / 100).toFixed(2)} SEK`,
      brand: brandNames.get(product.brandId ?? "") ?? "ScrapeRite",
      gtin: gtin?.trim(),
      mpn: mpn?.trim(),
    };
    const fields = Object.entries(attributes).flatMap(([name, value]) => value
      ? [`      <g:${name}>${xmlText(value)}</g:${name}>`]
      : []);
    return [`    <item>\n${fields.join("\n")}\n    </item>`];
  });

  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>ScrapeRite Sverige</title>
    <link>${canonicalOrigin().href}</link>
    <description>ScrapeRites svenska butikskatalog</description>
${items.join("\n")}
  </channel>
</rss>`, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "no-store" },
  });
}
