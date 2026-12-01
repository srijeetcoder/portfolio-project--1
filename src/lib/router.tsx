import { createBrowserRouter, RouterProvider, Navigate, Outlet, useLocation } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Navigation } from '../components/Navigation';
import { Footer } from '../components/Footer';
import { SmoothScroll } from '../components/SmoothScroll';
import { SceneTransitions } from '../components/SceneTransitions';
import { LoadingScreen } from '../components/LoadingScreen';

const Work = lazy(() => import('../pages/Work').then(m => ({ default: m.Work })));
const AboutPage = lazy(() => import('../pages/AboutPage').then(m => ({ default: m.AboutPage })));
const ServicesPage = lazy(() => import('../pages/ServicesPage').then(m => ({ default: m.ServicesPage })));
const ContactPage = lazy(() => import('../pages/ContactPage').then(m => ({ default: m.ContactPage })));

const LoadingFallback = () => (
  <div className="page-loading" role="status" aria-label="Loading page">
    <div className="page-loading-spinner" aria-hidden="true" />
  </div>
);

function PageTransitionWrapper() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        id="page-content"
        initial={{ clipPath: 'inset(0 0 0 0%)', opacity: 1, scale: 1 }}
        animate={{ clipPath: 'inset(0 0 0 0%)', opacity: 1, scale: 1, transition: { duration: 0 } }}
        exit={{
          // Leaving page burns away from the top edge — like a page being incinerated
          clipPath: 'inset(100% 0 0 0)',
          opacity: 0,
          scale: 0.98,
          filter: 'blur(8px) brightness(1.7)',
          transition: { duration: 0.85, ease: [0.76, 0, 0.24, 1] },
        }}
        transition={{ duration: 0.85, ease: [0.76, 0, 0.24, 1] }}
        style={{
          willChange: 'clip-path, opacity, transform, filter',
          width: '100%',
          background: 'var(--f-bg)',
        }}
      >
        <Suspense fallback={<LoadingFallback />}>
          <Outlet />
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
}

export function Layout() {
  return (
    <>
      <LoadingScreen />
      <SmoothScroll />
      <SceneTransitions />
      <Navigation />
      <main id="main-content">
        <PageTransitionWrapper />
      </main>
      <Footer />
    </>
  );
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/work" replace /> },
      { path: 'work', element: <Work /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'services', element: <ServicesPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: '*', element: <Navigate to="/work" replace /> },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}