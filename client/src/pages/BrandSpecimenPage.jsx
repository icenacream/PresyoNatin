import { Icon } from '@iconify/react';
import { brandIcons } from '../assets/icons/brandIcons.js';

export function BrandSpecimenPage() {
  return (
    <section className="specimen" aria-labelledby="specimen-title">
      <p className="eyebrow">Development only</p>
      <h1 id="specimen-title">Brand logo specimen</h1>
      <p>These companies are design specimens only. They are not PresyoNatin partners, payment providers, or market participants.</p>
      <p>Verified against the installed Iconify Simple Icons collection. Logos are shown for design review only.</p>
      <div className="specimen__grid">
        {brandIcons.map(({ label, identifier, icon }) => (
          <div className="specimen__item" key={label}>
            <div className="specimen__box" aria-hidden="true">
              {icon && <Icon icon={icon} height={56} />}
            </div>
            <strong>{label}</strong>
            <span>{icon ? identifier : 'Unavailable in installed collection'}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
