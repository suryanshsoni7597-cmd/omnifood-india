import { useEffect, useLayoutEffect, Suspense } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { motion, MotionConfig } from 'framer-motion';

// Shows the new page straight away with a short fade. The old page is not kept on
// screen to animate out, so a click never waits for an exit animation.
export default function AnimatedOutlet() {
  const location = useLocation();
  const outlet = useOutlet();

  // New page starts at the top (anchor links such as /#how scroll themselves).
  useLayoutEffect(() => {
    if (!location.hash) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname, location.hash]);

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.18, ease: 'easeOut' } }}>
        <Suspense fallback={<div className="min-h-screen" />}>{outlet}</Suspense>
      </motion.div>
    </MotionConfig>
  );
}

// Scrolls to an in-page anchor (/#how) after navigation.
export function useHashScroll() {
  const { hash, pathname } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 80);
    return () => clearTimeout(t);
  }, [hash, pathname]);
}
