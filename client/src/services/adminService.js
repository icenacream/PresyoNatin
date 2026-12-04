import { validateCatalogRecord } from '../utils/catalogValidation.js';
import { collection, doc, getDocs, query, where, orderBy, documentId, limit, startAfter, getCountFromServer, runTransaction, serverTimestamp, setDoc } from 'firebase/firestore';
import { getFirebaseClient } from './firebaseClient.js';
async function invalidateCatalog() {
  const { clearLiveCatalogCache } = await import('./liveCatalogService.js');
  clearLiveCatalogCache();
}

export async function requireAdministrator() {
  const { auth, db } = getFirebaseClient();
  const user = auth.currentUser;
  if (!user || (await user.getIdTokenResult()).claims.admin !== true) throw new Error('Administrator access is required.');
  return { db, user };
}

export async function getAdminCounts() {
  const { db } = await requireAdministrator();
  const targets = {
    pending: query(collection(db, 'priceReports'), where('status', '==', 'pending')),
    approved: query(collection(db, 'priceReports'), where('status', '==', 'approved')),
    rejected: query(collection(db, 'priceReports'), where('status', '==', 'rejected')),
    products: collection(db, 'products'), markets: collection(db, 'markets'),
  };
  return Object.fromEntries(await Promise.all(Object.entries(targets).map(async ([key, target]) => [key, (await getCountFromServer(target)).data().count])));
}

export async function getAdminReports(status = 'pending', cursor = null) {
  const { db } = await requireAdministrator();
  if (!['pending', 'approved', 'rejected'].includes(status)) throw new Error('Choose a valid report status.');
  const constraints = [where('status', '==', status), orderBy('submittedAt', 'desc'), limit(20)];
  if (cursor) constraints.push(startAfter(cursor));
  const snapshot = await getDocs(query(collection(db, 'priceReports'), ...constraints));
  return { items: snapshot.docs.map((item) => ({ ...item.data(), id: item.id })), cursor: snapshot.docs.at(-1) || null, hasMore: snapshot.size === 20 };
}

export async function reviewReport(id, decision, reason = '', expectedStatus = 'pending') {
  const { db, user } = await requireAdministrator();
  if (!['approved', 'rejected'].includes(decision)) throw new Error('Choose approve or reject.');
  if (decision === 'rejected' && (!reason.trim() || reason.trim().length > 300)) throw new Error('Enter a review reason between 1 and 300 characters.');
  await runTransaction(db, async (transaction) => {
    const reference = doc(db, 'priceReports', id);
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists()) throw new Error('This report no longer exists.');
    const report = snapshot.data();
    if (report.submitterUid === user.uid) throw new Error('Another administrator must review your report.');
    if (report.status !== expectedStatus || !['pending', 'approved'].includes(report.status) || (report.status === 'approved' && decision !== 'rejected')) throw new Error('This report changed or is already closed. Reload the list.');
    const published = doc(db, 'publicPriceReports', id);
    transaction.update(reference, { status: decision, reviewerUid: user.uid, reviewedAt: serverTimestamp(), rejectionReason: decision === 'rejected' ? reason.trim() : '' });
    if (decision === 'approved') {
      const { productId, marketId, priceCentavos, quantity, unit, observedAt } = report;
      transaction.set(published, { productId, marketId, priceCentavos, quantity, unit, observedAt, sourceReportId: id, publishedAt: serverTimestamp() });
    } else transaction.delete(published);
  });
  await invalidateCatalog();
}

export async function getAdminCatalog(kind, cursor = null) {
  if (!['products', 'markets'].includes(kind)) throw new Error('Unknown catalog.');
  const { db } = await requireAdministrator();
  const constraints = [orderBy(documentId()), limit(20)];
  if (cursor) constraints.push(startAfter(cursor));
  const snapshot = await getDocs(query(collection(db, kind), ...constraints));
  return { items: snapshot.docs.map((item) => ({ ...item.data(), id: item.id })), cursor: snapshot.docs.at(-1) || null, hasMore: snapshot.size === 20 };
}

export async function saveCatalogRecord(kind, fields, existing = null) {
  if (!['products', 'markets'].includes(kind)) throw new Error('Unknown catalog.');
  const errors = validateCatalogRecord(kind, fields);
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
  const { db } = await requireAdministrator();
  const product = kind === 'products';
  const keys = product ? ['name', 'category', 'variety', 'brand'] : ['name', 'region', 'province', 'cityMunicipality', 'description'];
  const data = Object.fromEntries(keys.map((key) => [key, String(fields[key] || '').trim()]));
  if (product && existing?.brand === null) data.brand = null;
  if (product) Object.assign(data, { packageQuantity: Number(fields.packageQuantity), packageUnit: fields.packageUnit, keywords: String(fields.keywords || '').split(',').map((word) => word.trim()).filter(Boolean) });
  Object.assign(data, { active: fields.active === true, createdAt: existing?.createdAt || serverTimestamp(), updatedAt: serverTimestamp() });
  const reference = existing ? doc(db, kind, existing.id) : doc(collection(db, kind));
  await setDoc(reference, data);
  await invalidateCatalog();
  return reference.id;
}
