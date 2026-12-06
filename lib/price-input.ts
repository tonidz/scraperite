export function hundredths(value: string) {
  if (!/^\d{1,8}([.,]\d{1,2})?$/.test(value)) return null;
  const amount = Math.round(Number(value.replace(",", ".")) * 100);
  return amount <= 2147483647 ? amount : null;
}
