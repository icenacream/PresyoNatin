import { useEffect, useRef } from 'react';

let motionLibrary;
function loadMotion() {
  motionLibrary ||= Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
  return motionLibrary;
}

export function useReveal(dependency = '') {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current;
    if (!root || !window.matchMedia) return;
    let disposed = false;
    let media;
    // Content stays readable if animation is disabled or the chunk cannot load.
    loadMotion().then(([{ gsap }, { ScrollTrigger }]) => {
      if (disposed) return;
      gsap.registerPlugin(ScrollTrigger);
      media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const groups = root.matches('[data-motion]') ? [root]
          : [...root.querySelectorAll('[data-motion]:not([data-motion="words"])')];
        const cleanups = [];
        groups.forEach((group) => {
          const effect = group.dataset.motion;
          const targets = effect === 'words' ? [...group.querySelectorAll('.reveal-word')]
            : group.hasAttribute('data-stagger') ? [...group.children] : [group];
          if (!targets.length || group.getBoundingClientRect().bottom <= 0 || group.contains(document.activeElement)) return;
          group.dataset.reveal = 'waiting';
          const timeline = gsap.timeline({
            scrollTrigger: { trigger: group, start: 'top 92%', once: true },
            onStart: () => { group.dataset.reveal = 'animating'; },
            onComplete: () => { group.dataset.reveal = 'visible'; },
          });
          timeline.fromTo(targets, {
            opacity: 0, y: effect === 'fade' ? 0 : effect === 'words' ? 8 : 16,
            filter: effect === 'blur' || effect === 'words' ? 'blur(4px)' : 'blur(0px)',
          }, {
            opacity: 1, y: 0, filter: 'blur(0px)', duration: .55,
            stagger: { amount: Math.min(.3, Math.max(0, targets.length - 1) * .07) },
            ease: 'power2.out', clearProps: 'opacity,transform,filter',
          });
          // Reveal immediately when a keyboard user focuses a contained link.
          const revealOnFocus = () => timeline.progress(1);
          group.addEventListener('focusin', revealOnFocus);
          cleanups.push(() => {
            group.removeEventListener('focusin', revealOnFocus);
            delete group.dataset.reveal;
          });
        });
        ScrollTrigger.refresh();
        // Async catalog content can move sections after the first layout.
        let frame;
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(() => ScrollTrigger.refresh());
        });
        observer?.observe(root);
        return () => {
          observer?.disconnect();
          cancelAnimationFrame(frame);
          cleanups.forEach((cleanup) => cleanup());
        };
      }, root);
    }).catch(() => { media?.revert(); });
    return () => { disposed = true; media?.revert(); };
  }, [dependency]);
  return ref;
}
