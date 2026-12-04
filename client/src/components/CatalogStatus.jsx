export function CatalogStatus({ request, children }) {
  if (request.status === 'loading') {
    return <div className="catalog-state" role="status">Loading local examples…</div>;
  }

  if (request.status === 'error') {
    return (
      <div className="catalog-state catalog-state--error" role="alert">
        <p>{request.error}</p>
        <button className="button" type="button" onClick={request.retry}>Try again</button>
      </div>
    );
  }

  return children(request.data);
}
