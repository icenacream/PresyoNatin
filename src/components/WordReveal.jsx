import { useReveal } from '../hooks/useReveal.js';

export function WordReveal({ text, id }) {
  const ref = useReveal();
  return (
    <h2 id={id} className="word-reveal" aria-label={text} ref={ref}>
      {text.split(' ').map((word, index) => (
        <span key={`${word}-${index}`} aria-hidden="true" style={{ '--word-index': index }}>
          {index > 0 ? ' ' : ''}{word}
        </span>
      ))}
    </h2>
  );
}
