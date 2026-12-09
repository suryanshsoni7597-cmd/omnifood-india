import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import CartDrawer from '../components/shared/CartDrawer';
import AnimatedOutlet, { useHashScroll } from '../components/shared/PageTransition';

export default function MainLayout() {
  useHashScroll();
  return (
    <div className="min-h-screen" style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
      <Navbar />
      <CartDrawer />
      <main>
        <AnimatedOutlet />
      </main>
      <Footer />
    </div>
  );
}
