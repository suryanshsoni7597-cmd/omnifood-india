import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import MainLayout from './layouts/MainLayout';
import AdminLayout from './layouts/AdminLayout';
import { useAuthStore } from './store/authStore';
import LoadingSpinner from './components/shared/LoadingSpinner';
import ErrorBoundary from './components/shared/ErrorBoundary';

const loaders = {
  Home: () => import('./pages/Home'),
  About: () => import('./pages/About'),
  Meals: () => import('./pages/Meals'),
  MealDetail: () => import('./pages/MealDetail'),
  Pricing: () => import('./pages/Pricing'),
  Contact: () => import('./pages/Contact'),
  Login: () => import('./pages/Login'),
  Signup: () => import('./pages/Signup'),
  ForgotPassword: () => import('./pages/ForgotPassword'),
  ResetPassword: () => import('./pages/ResetPassword'),
  Cart: () => import('./pages/Cart'),
  Checkout: () => import('./pages/Checkout'),
  OrderConfirmation: () => import('./pages/OrderConfirmation'),
  OrderDetail: () => import('./pages/OrderDetail'),
  Dashboard: () => import('./pages/Dashboard'),
  NotFound: () => import('./pages/NotFound'),
  AdminDashboard: () => import('./pages/admin/AdminDashboard'),
  ManageUsers: () => import('./pages/admin/ManageUsers'),
  ManageMeals: () => import('./pages/admin/ManageMeals'),
  ManageOrders: () => import('./pages/admin/ManageOrders'),
  ManageSubscriptions: () => import('./pages/admin/ManageSubscriptions'),
  ManageCoupons: () => import('./pages/admin/ManageCoupons'),
};

const Home = lazy(loaders.Home);
const About = lazy(loaders.About);
const Meals = lazy(loaders.Meals);
const MealDetail = lazy(loaders.MealDetail);
const Pricing = lazy(loaders.Pricing);
const Contact = lazy(loaders.Contact);
const Login = lazy(loaders.Login);
const Signup = lazy(loaders.Signup);
const ForgotPassword = lazy(loaders.ForgotPassword);
const ResetPassword = lazy(loaders.ResetPassword);
const Cart = lazy(loaders.Cart);
const Checkout = lazy(loaders.Checkout);
const OrderConfirmation = lazy(loaders.OrderConfirmation);
const OrderDetail = lazy(loaders.OrderDetail);
const Dashboard = lazy(loaders.Dashboard);
const NotFound = lazy(loaders.NotFound);

const AdminDashboard = lazy(loaders.AdminDashboard);
const ManageUsers = lazy(loaders.ManageUsers);
const ManageMeals = lazy(loaders.ManageMeals);
const ManageOrders = lazy(loaders.ManageOrders);
const ManageSubscriptions = lazy(loaders.ManageSubscriptions);
const ManageCoupons = lazy(loaders.ManageCoupons);

// Warm the page chunks once the browser is idle so route changes animate without a loading gap.
if (typeof window !== 'undefined') {
  const warm = () => {
    const staff = useAuthStore.getState().isStaff?.();
    Object.entries(loaders)
      .filter(([name]) => staff || (!name.startsWith('Admin') && !name.startsWith('Manage')))
      .forEach(([, load]) => load().catch(() => {}));
  };
  (window.requestIdleCallback || ((cb) => setTimeout(cb, 1500)))(warm);
}

// Guards a route by sign-in and, optionally, by role. The server enforces the same rules.
const ProtectedRoute = ({ children, adminOnly = false, staffOnly = false }) => {
  const { isAuthenticated, isAdmin, isStaff } = useAuthStore();
  const location = useLocation();
  if (!isAuthenticated()) {
    // While the page animates out, this guard can re-render with the new /login address.
    // Redirecting again then would replace the real destination with /login.
    if (location.pathname === '/login') return null;
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (staffOnly && !isStaff()) return <Navigate to="/" replace />;
  if (adminOnly && !isAdmin()) return <Navigate to={isStaff() ? '/admin/orders' : '/'} replace />;
  return children;
};

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: { background: 'var(--bg-card-solid)', color: 'var(--text-primary)', border: '1px solid var(--border-card)', borderRadius: '9999px', fontFamily: 'Poppins, sans-serif', fontSize: '14px' },
            success: { iconTheme: { primary: '#22c55e', secondary: '#fff' } },
          }}
        />
        <Suspense fallback={<LoadingSpinner />}>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/"          element={<Home />} />
              <Route path="/about"     element={<About />} />
              <Route path="/meals"     element={<Meals />} />
              <Route path="/meals/:id" element={<MealDetail />} />
              <Route path="/pricing"   element={<Pricing />} />
              <Route path="/contact"   element={<Contact />} />
              <Route path="/login"     element={<Login />} />
              <Route path="/signup"    element={<Signup />} />
              <Route path="/forgot-password"        element={<ForgotPassword />} />
              <Route path="/reset-password/:token"  element={<ResetPassword />} />
              <Route path="/cart"      element={<Cart />} />
              <Route path="/checkout"  element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
              <Route path="/order-confirmation/:id" element={<ProtectedRoute><OrderConfirmation /></ProtectedRoute>} />
              <Route path="/orders/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            </Route>
            <Route path="/admin" element={<ProtectedRoute staffOnly><AdminLayout /></ProtectedRoute>}>
              <Route index                     element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />
              <Route path="orders"             element={<ManageOrders />} />
              <Route path="users"              element={<ProtectedRoute adminOnly><ManageUsers /></ProtectedRoute>} />
              <Route path="meals"              element={<ProtectedRoute adminOnly><ManageMeals /></ProtectedRoute>} />
              <Route path="coupons"            element={<ProtectedRoute adminOnly><ManageCoupons /></ProtectedRoute>} />
              <Route path="subscriptions"      element={<ProtectedRoute adminOnly><ManageSubscriptions /></ProtectedRoute>} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
