import { Link } from 'react-router';

export function PagePlaceholder({ eyebrow, title, description, nextPhase }) {
  return (
    <section className="page-placeholder" aria-labelledby="page-title">
      <p className="eyebrow">{eyebrow}</p>
      <h1 id="page-title">{title}</h1>
      <p className="page-placeholder__description">{description}</p>
      <div className="phase-card">
        <span className="status-dot" aria-hidden="true" />
        <p>This page is part of the Phase {nextPhase} build. The navigation and layout are ready for review.</p>
      </div>
      <Link className="text-link" to="/">Back to home</Link>
    </section>
  );
}
