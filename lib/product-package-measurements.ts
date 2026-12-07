export const packageMeasurementFields = [
  ["package_length_mm", "Längd (mm)"],
  ["package_width_mm", "Bredd (mm)"],
  ["package_height_mm", "Höjd (mm)"],
  ["package_weight_g", "Vikt (g)"],
] as const;

export function parsePackageMeasurement(value: string) {
  if (!/^\d{1,6}(?:[.,]\d{1,2})?$/.test(value)) return null;
  const amount = Number(value.replace(",", "."));
  return amount > 0 ? amount : null;
}

export function readProductPackageMeasurements(product?: { id: string; metadata: Record<string, string> }) {
  // ScrapeRite catalog, page 11: SRTW6GPO retail 6-pack.
  // https://scraperite.com/media/scraperite-catalog-2024.pdf#page=13
  const isWideSixPack = product?.id === "prod_shop_wide_gripper_orange" &&
    (product.metadata.sku || product.metadata.SKU) === "SRTW6GPO";
  const factoryPack = isWideSixPack ? [260, 140, 14, 120] : [];
  const [length, width, height, weight] = packageMeasurementFields.map(([key], index) => {
    const saved = product?.metadata[key];
    return saved === undefined ? factoryPack[index] ?? null : parsePackageMeasurement(saved);
  });
  return { length, width, height, weight };
}
