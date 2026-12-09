import { useEffect, Suspense } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';

const ease = [0.22, 1, 0.36, 1];

// Fades and lifts each route in, and fades the old one out, keyed on the path.
export default function AnimatedOutlet() {
  const location = useLocation();
  const outlet = useOutlet();

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo({ top: 0, behavior: 'instant' })}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease } }}
          exit={{ opacity: 0, y: -8, transition: { duration: 0.2, ease: 'easeIn' } }}>
          <Suspense fallback={<div className="min-h-screen" />}>{outlet}</Suspense>
        </motion.div>
      </AnimatePresence>
    </MotionConfig>
  );
}

// Scrolls to an in-page anchor (/#how) after navigation.
export function useHashScroll() {
  const { hash, pathname } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 300);
    return () => clearTimeout(t);
  }, [hash, pathname]);
}
