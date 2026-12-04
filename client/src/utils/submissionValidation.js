export function parsePriceCentavos(value) {
  if (typeof value !== 'string' || !/^\d{1,6}(\.\d{1,2})?$/.test(value)) throw new Error('Enter a price with up to two decimal places.');
  const [pesos, fraction = ''] = value.split('.');
  const amount = Number(pesos) * 100 + Number(fraction.padEnd(2, '0'));
  if (amount < 1 || amount > 10000000) throw new Error('Price must be between ₱0.01 and ₱100,000.00.');
  return amount;
}

export function validateSubmission(fields, now = new Date()) {
  const errors = {};
  if (!fields.productId) errors.productId = 'Choose a product.';
  if (!fields.marketId) errors.marketId = 'Choose a market.';
  try { parsePriceCentavos(fields.price); } catch (error) { errors.price = error.message; }
  const date = new Date(fields.observedAt);
  if (!fields.observedAt || !Number.isFinite(date.getTime()) || date > now) errors.observedAt = 'Choose a valid observation time that is not in the future.';
  if ((fields.notes || '').trim().length > 300) errors.notes = 'Keep notes to 300 characters.';
  return errors;
}
