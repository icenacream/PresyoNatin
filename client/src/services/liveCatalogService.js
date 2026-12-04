import { collection, getDocsFromServer, query, where, limit } from 'firebase/firestore';
import { getFirebaseClient } from './firebaseClient.js';

// Small pilot catalog: fail visibly at the cap rather than compare a partial dataset.
// A shared one-minute cache prevents repeating these reads on every route change.
let pending;
let expiresAt = 0;
export function clearLiveCatalogCache() { pending = null; expiresAt = 0; }
async function readBounded(name, maximum, activeOnly = false) {
  const constraints = activeOnly ? [where('active', '==', true)] : [];
  const snapshot = await getDocsFromServer(query(collection(getFirebaseClient().db, name), ...constraints, limit(maximum + 1)));
  if (snapshot.size > maximum) throw new Error('The live catalog exceeds the pilot limit. Comparisons are unavailable until catalog pagination is expanded.');
  return snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
}

export function getLiveCatalog() {
  if (pending && Date.now() < expiresAt) return pending;
  expiresAt = Date.now() + 60000;
  pending = Promise.all([
    readBounded('products', 100, true),
    readBounded('markets', 50, true),
    readBounded('publicPriceReports', 500),
  ]).then(([products, markets, reports]) => ({
    products, markets,
    reports: reports.filter((report) => products.some((product) => product.id === report.productId) && markets.some((market) => market.id === report.marketId)).map((report) => {
      if (!report.observedAt?.toDate || !report.publishedAt?.toDate || !report.sourceReportId || !Number.isInteger(report.priceCentavos) || report.priceCentavos <= 0 || report.priceCentavos > 10000000 || report.unit !== 'package' || report.quantity !== 1) {
        throw new Error('A public price record is invalid. Comparisons are unavailable until it is corrected.');
      }
      return { ...report, status: 'approved', observedAt: report.observedAt.toDate().toISOString(), publishedAt: report.publishedAt.toDate().toISOString() };
    }),
  })).catch((error) => { pending = null; throw error; });
  return pending;
}
