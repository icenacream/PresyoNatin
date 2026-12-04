import { useEffect } from 'react';

// A brief entrance, without delaying navigation or remounting form state.
export function useEnterMotion(ref, changeKey, kind = 'page', enabled = true) {
  useEffect(() => {
    const root = ref.current;
    if (!root || !enabled || !window.matchMedia) return;
    let disposed = false;
    let media;
    const started = performance.now();

    import('gsap').then(({ gsap }) => {
      // Don't animate late if the library took a while to download.
      if (disposed || performance.now() - started > 500) return;
      media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const targets = kind === 'tabs'
          ? [...root.querySelectorAll('[role="tabpanel"]:not([hidden]) > *')]
          : [root.querySelector('.admin-content, .user-feed, .user-detail, .auth-card') || root.firstElementChild].filter(Boolean);
        if (!targets.length || targets.some((target) => target.contains(document.activeElement))) return;

        root.dataset.enterMotion = 'animating';
        const timeline = gsap.timeline({ onComplete: () => { root.dataset.enterMotion = 'visible'; } });
        timeline.fromTo(targets, {
          opacity: kind === 'tabs' ? 0 : .65,
          y: kind === 'tabs' ? 10 : 8,
          filter: kind === 'tabs' ? 'blur(2px)' : 'blur(0px)',
        }, {
          opacity: 1, y: 0, filter: 'blur(0px)',
          duration: .32, stagger: kind === 'tabs' ? .045 : 0,
          ease: 'power2.out', clearProps: 'opacity,transform,filter',
        });
        const finishOnFocus = () => timeline.progress(1);
        root.addEventListener('focusin', finishOnFocus);
        return () => {
          root.removeEventListener('focusin', finishOnFocus);
          delete root.dataset.enterMotion;
        };
      }, root);
    }).catch(() => { media?.revert(); });

    return () => { disposed = true; media?.revert(); };
  }, [ref, changeKey, kind, enabled]);
}
