import { formatObservedDate, formatPeso } from '../utils/format.js';
import { isStaleReport } from '../utils/reportSelection.js';

export function PriceObservation({ report, unit, compact = false }) {
  if (!report) return <span className="missing-price">No approved price report</span>;

  const stale = isStaleReport(report);
  return (
    <div className={`price-observation ${compact ? 'price-observation--compact' : ''}`}>
      <strong>{formatPeso(report.priceCentavos)} <small>/ {unit}</small></strong>
      <span>Observed {formatObservedDate(report.observedAt)}</span>
      {stale && <span className="freshness freshness--stale">Older than 14 days</span>}
    </div>
  );
}
