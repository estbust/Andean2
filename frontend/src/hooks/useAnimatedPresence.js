import { useState, useEffect } from 'react';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function getPrefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

/**
 * Manages mount/unmount presence with smooth enter and exit transitions.
 * Respects `prefers-reduced-motion: reduce` by toggling visibility immediately without delay.
 */
export function useAnimatedPresence(isOpen, duration = 260) {
  const prefersReducedMotion = getPrefersReducedMotion();
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(isOpen);

  useEffect(() => {
    if (getPrefersReducedMotion()) {
      setShouldRender(isOpen);
      setIsVisible(isOpen);
      return undefined;
    }

    if (isOpen) {
      setShouldRender(true);
      let raf1 = null;
      let raf2 = null;

      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });

      return () => {
        if (raf1 !== null) cancelAnimationFrame(raf1);
        if (raf2 !== null) cancelAnimationFrame(raf2);
      };
    }

    setIsVisible(false);
    const timer = setTimeout(() => {
      setShouldRender(false);
    }, duration);

    return () => clearTimeout(timer);
  }, [isOpen, duration]);

  if (prefersReducedMotion) {
    return { shouldRender: isOpen, isVisible: isOpen };
  }

  return { shouldRender, isVisible };
}

export default useAnimatedPresence;
