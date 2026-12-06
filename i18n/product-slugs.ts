const originalProducts = new Map([
  ["prod_shop_big_gripper_orange", "big-gripper-orange"],
  ["prod_shop_wide_gripper_orange", "wide-gripper-orange"],
  ["prod_shop_lil_gripper_orange", "lil-gripper-orange-pack"],
  ["prod_shop_lil_gripper_mix", "lil-gripper-mix-pack"],
]);
const originalIds = new Map(Array.from(originalProducts, ([id, slug]) => [slug, id]));
const productPrefix = "prod_shop_url_";
const readableSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function productSlug(id: string) {
  return originalProducts.get(id) ?? (id.startsWith(productPrefix)
    ? id.slice(productPrefix.length).replaceAll("_", "-")
    : id);
}

export function productIdFromReference(reference: string) {
  return originalIds.get(reference) ?? (readableSlug.test(reference) && reference.length <= 96
    ? productPrefix + reference.replaceAll("-", "_")
    : reference);
}

export function newProductId(name: string, suffix?: string) {
  const slug = name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
    .slice(0, 76).replace(/-$/, "") || "produkt";
  const uniqueSlug = suffix ? `${slug}-${suffix}` : slug;
  return originalIds.has(uniqueSlug) ? null : productIdFromReference(uniqueSlug);
}
