export const STALE_AFTER_DAYS = 14;

export function compareReportRecency(left, right) {
  return right.observedAt.localeCompare(left.observedAt)
    || right.publishedAt.localeCompare(left.publishedAt)
    || right.sourceReportId.localeCompare(left.sourceReportId);
}

export function latestApprovedByPair(reports) {
  const latest = new Map();
  for (const report of reports) {
    if (report.status !== 'approved') continue;
    const key = `${report.productId}|${report.marketId}`;
    const previous = latest.get(key);
    if (!previous || compareReportRecency(report, previous) < 0) latest.set(key, report);
  }
  return [...latest.values()];
}

function manilaCalendarDay(value) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date(value));
  const fields = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${fields.year}-${fields.month}-${fields.day}`;
}

export function reportAgeDays(observedAt, now = new Date()) {
  const observed = Date.parse(`${manilaCalendarDay(observedAt)}T00:00:00Z`);
  const current = Date.parse(`${manilaCalendarDay(now)}T00:00:00Z`);
  return Math.max(0, Math.floor((current - observed) / 86400000));
}

export function isStaleReport(report, now = new Date()) {
  return reportAgeDays(report.observedAt, now) > STALE_AFTER_DAYS;
}
