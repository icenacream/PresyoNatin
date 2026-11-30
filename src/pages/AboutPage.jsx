import { useReveal } from '../hooks/useReveal.js';
import { Link } from 'react-router';
import { WordReveal } from '../components/WordReveal.jsx';

export function AboutPage() {
  const motionRef = useReveal();
  return (
    <section ref={motionRef} className="about-page" aria-labelledby="about-title">
      <header className="section-heading" data-motion="fade">
        <p className="eyebrow">About PresyoNatin</p>
        <h1 id="about-title">Prices with context.</h1>
        <p>PresyoNatin is being built to help Philippine shoppers compare community reported prices for essential products.</p>
      </header>
      <div className="about-panel">
        <WordReveal id="about-how" text="How it works" />
        <div className="about-steps" data-motion="slide" data-stagger>
          <article><span>01</span><h3>Find a product</h3><p>Choose a specific variety and package size so prices are comparable.</p></article>
          <article><span>02</span><h3>Check the report</h3><p>See the market, observed date, and whether a report is older than 14 days.</p></article>
          <article><span>03</span><h3>Share an observation</h3><p>Members will be able to submit a price. An administrator reviews it before it appears publicly.</p></article>
        </div>
      </div>
      <div className="about-clarity" data-motion="blur">
        <h2 id="price-disclaimer" tabIndex={-1}>Understand the estimate</h2>
        <p>A report reflects one observation, not a guaranteed store price or product availability. Missing reports stay missing. The banner identifies demo, local emulator, or live mode. Demo records are fictional. Live comparisons use only published approved reports.</p>
        <Link className="button button--primary" to="/products">Explore products</Link>
      </div>
    </section>
  );
}
