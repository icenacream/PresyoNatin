export function formatPeso(centavos) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(centavos / 100);
}

export function formatObservedDate(value) {
  return new Intl.DateTimeFormat('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium' }).format(new Date(value));
}

export function productUnit(product) {
  return `${product.packageQuantity} ${product.packageUnit}`;
}

export function marketLocation(market) {
  return `${market.cityMunicipality}, ${market.province}`;
}
