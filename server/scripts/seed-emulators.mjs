import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import { demoProducts, demoMarkets, demoPriceReports } from '../../client/src/fixtures/demoCatalog.js';

// Hard-coded loopback and demo project: this script must never seed a real project.
const environment = await initializeTestEnvironment({ projectId: 'demo-presyonatin', firestore: { host: '127.0.0.1', port: 8080, rules: readFileSync('firestore.rules', 'utf8') } });
try {
  await environment.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    for (const { id, ...product } of demoProducts) await setDoc(doc(db, 'products', id), product);
    for (const { id, ...market } of demoMarkets) await setDoc(doc(db, 'markets', id), market);
    for (const report of demoPriceReports.filter((item) => item.status === 'approved')) {
      const { productId, marketId, priceCentavos, quantity, unit, sourceReportId } = report;
      await setDoc(doc(db, 'publicPriceReports', report.id), {
        productId, marketId, priceCentavos, quantity, unit, sourceReportId,
        observedAt: Timestamp.fromDate(new Date(report.observedAt)),
        publishedAt: Timestamp.fromDate(new Date(report.publishedAt)),
      });
    }
  });
  console.log('Seeded fictional examples into the local demo-presyonatin emulator only.');
} finally { await environment.cleanup(); }
