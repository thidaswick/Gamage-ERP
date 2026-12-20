export const money = (value: number) =>
  new Intl.NumberFormat("en-LK", { maximumFractionDigits: 2 }).format(value);
export const lkr = (value: number) => `LKR ${money(value)}`;
export function invoiceTotals(
  lines: { quantity: number; price: number; discount: number; tax: number }[],
  paid = 0,
) {
  let subtotal = 0,
    discount = 0,
    tax = 0;
  for (const line of lines) {
    const base = Math.round(line.quantity * line.price * 100);
    const reduction = Math.round((base * line.discount) / 100);
    subtotal += base;
    discount += reduction;
    tax += Math.round(((base - reduction) * line.tax) / 100);
  }
  const total = subtotal - discount + tax;
  return {
    subtotal: subtotal / 100,
    discount: discount / 100,
    tax: tax / 100,
    total: total / 100,
    outstanding: Math.max(0, total - Math.round(paid * 100)) / 100,
  };
}
export function allocations(amount: number, percentages: number[]) {
  const totalPercent = percentages.reduce((a, b) => a + b, 0);
  const amounts = percentages.map((p) => Math.round(amount * p) / 100);
  return {
    amounts,
    totalPercent,
    total: amounts.reduce((a, b) => a + b, 0),
    balance: Math.round(amount * 100 - amounts.reduce((a, b) => a + Math.round(b * 100), 0)) / 100,
    valid: totalPercent <= 100 && percentages.every((p) => p >= 0),
  };
}
export function production(input: number, loss: number, packGrams: number, cost: number) {
  const output = Math.max(0, input - loss);
  const packages = packGrams > 0 ? Math.floor((output * 1000) / packGrams) : 0;
  return {
    output,
    packages,
    yield: input > 0 ? (output / input) * 100 : 0,
    wastage: input > 0 ? (loss / input) * 100 : 0,
    unitCost: packages ? Math.round((cost * 100) / packages) / 100 : 0,
  };
}
export function taxPreview(amount: number, rate: number, inclusive: boolean) {
  const gross = Math.round(amount * 100);
  const tax = inclusive
    ? gross - Math.round(gross / (1 + rate / 100))
    : Math.round((gross * rate) / 100);
  return {
    tax: tax / 100,
    net: (inclusive ? gross - tax : gross) / 100,
    total: (inclusive ? gross : gross + tax) / 100,
  };
}
