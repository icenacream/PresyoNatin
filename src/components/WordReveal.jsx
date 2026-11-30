import { Fragment } from 'react';
import { useReveal } from '../hooks/useReveal.js';

export function WordReveal({ text, id, as: Heading = 'h2' }) {
  const ref = useReveal(text);
  return (
    <Heading id={id} tabIndex={-1} className="word-reveal" aria-label={text} ref={ref} data-motion="words">
      {text.split(/(\s+)/).map((word, index) => (
        <Fragment key={index}>{/^\s+$/.test(word) ? word : <span className="reveal-word" aria-hidden="true">{word}</span>}</Fragment>
      ))}
    </Heading>
  );
}
