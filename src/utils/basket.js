import { isStaleReport, latestApprovedByPair } from './reportSelection.js';

export function compareBasket(items, marketIds, reports, now = new Date()) {
  const latest = latestApprovedByPair(reports);
  return marketIds.map((marketId) => {
    const lines = items.map((item) => {
      const report = latest.find((r) => r.productId === item.productId && r.marketId === marketId);
      const status = !report ? 'Missing' : report.unit !== 'package' || report.quantity !== 1 ? 'Incompatible unit' : isStaleReport(report, now) ? 'Stale' : 'Available';
      return { ...item, report, status, subtotal: status === 'Available' ? report.priceCentavos * item.quantity : null };
    });
    const complete = lines.length > 0 && lines.every((line) => line.subtotal !== null);
    return { marketId, lines, complete, total: complete ? lines.reduce((sum, line) => sum + line.subtotal, 0) : null };
  }).sort((a, b) => Number(b.complete) - Number(a.complete) || (a.total ?? Infinity) - (b.total ?? Infinity) || a.marketId.localeCompare(b.marketId));
}
