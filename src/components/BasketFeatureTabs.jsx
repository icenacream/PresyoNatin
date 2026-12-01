import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { useEnterMotion } from '../hooks/useEnterMotion.js';

const features = [
  { id: 'build', label: 'Build', title: 'Your usual essentials', description: 'Add the products you buy regularly and choose how many packages you need.' },
  { id: 'compare', label: 'Compare', title: 'See market estimates', description: 'Choose markets and compare estimated basket totals using approved price reports. Only complete, fresh baskets are ranked.' },
  { id: 'review', label: 'Review', title: 'Know what is missing', description: 'Check observation dates and see missing or older prices before deciding where to shop.' },
];

export function BasketFeatureTabs() {
  const [active, setActive] = useState(0);
  const tabs = useRef([]);
  const panel = useRef(null);
  useEnterMotion(panel, active, 'tabs');

  function handleKeyDown(event, index) {
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % features.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + features.length) % features.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = features.length - 1;
    else return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  return <section className="basket-feature" aria-labelledby="basket-title">
    <div className="basket-feature__intro" data-motion="slide" data-stagger>
      <p className="eyebrow">Plan your usual shop</p>
      <h2 id="basket-title">Compare your usual basket</h2>
      <p>A simple way to plan your essentials across markets.</p>
      <Link className="button button--light" to="/basket">Open my basket</Link>
    </div>
    <div ref={panel} className="basket-feature__panel">
      <div className="basket-tabs" role="tablist" aria-label="Basket features">
        {features.map((feature, index) => <button key={feature.id} ref={(element) => { tabs.current[index] = element; }} type="button" role="tab" id={`basket-tab-${feature.id}`} aria-controls={`basket-panel-${feature.id}`} aria-selected={active === index} tabIndex={active === index ? 0 : -1} onClick={() => setActive(index)} onKeyDown={(event) => handleKeyDown(event, index)}>{feature.label}</button>)}
      </div>
      {features.map((feature, index) => <div key={feature.id} className="basket-tab-panel" role="tabpanel" id={`basket-panel-${feature.id}`} aria-labelledby={`basket-tab-${feature.id}`} hidden={active !== index} tabIndex={0}>
        <h3>{feature.title}</h3><p>{feature.description}</p>
      </div>)}
    </div>
  </section>;
}
