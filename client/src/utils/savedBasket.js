export const MAX_BASKET_ITEMS = 20;
export const MAX_BASKET_MARKETS = 10;
const canonicalId = /^[A-Za-z0-9_-]{1,128}$/;

export function validateBasketDraft({ items, marketIds }) {
  if (!Array.isArray(items) || items.length > MAX_BASKET_ITEMS) throw new Error('Use up to 20 products in a saved basket.');
  if (new Set(items.map((item) => item?.productId)).size !== items.length) throw new Error('Each product can appear only once.');
  if (items.some((item) => !item || typeof item.productId !== 'string' || !canonicalId.test(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99)) throw new Error('Each product needs a valid ID and 1 to 99 whole packages.');
  if (!Array.isArray(marketIds) || marketIds.length > MAX_BASKET_MARKETS || new Set(marketIds).size !== marketIds.length || marketIds.some((id) => typeof id !== 'string' || !canonicalId.test(id))) throw new Error('Choose up to 10 different markets.');
}

export function decodeSavedBasket(data) {
  if (!data || !data.items || typeof data.items !== 'object' || Array.isArray(data.items)) throw new Error('The saved basket has an invalid format.');
  const draft = { items: Object.entries(data.items).map(([productId, quantity]) => ({ productId, quantity })), marketIds: data.preferredMarketIds };
  validateBasketDraft(draft);
  if (!Number.isInteger(data.revision) || data.revision < 1) throw new Error('The saved basket version is invalid.');
  return { ...draft, revision: data.revision };
}
