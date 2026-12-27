import FindJobs from '@/pages/FindJobs';
import About from '@/pages/About';
import { type ReactNode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import Footer from '@/components/layout/Footer';
import Navbar from '@/components/layout/Navbar';
import Hero from '@/hero';
import JobApply from '@/pages/JobApply';
// JobDetail backup kept untouched at pages/JobDetail.tsx for future re-enable.

const EXTERNAL_TO_LOCAL_ROUTE: Record<string, string> = {
  'https://careerpageconsulting.com/': '/',
  'https://careerpageconsulting.com': '/',
  'https://careerpageconsulting.com/jobs/': '/jobs',
  'https://careerpageconsulting.com/jobs': '/jobs',
  'https://careerpageconsulting.com/about/': '/about',
  'https://careerpageconsulting.com/about': '/about',
};

const CAREERPAGE_HOSTS = new Set([
  'careerpageconsulting.com',
  'www.careerpageconsulting.com',
]);

function resolveLocalRoute(href: string): string | null {
  if (Object.prototype.hasOwnProperty.call(EXTERNAL_TO_LOCAL_ROUTE, href)) {
    return EXTERNAL_TO_LOCAL_ROUTE[href];
  }
  try {
    const url = new URL(href, window.location.origin);
    if (!CAREERPAGE_HOSTS.has(url.hostname.toLowerCase())) return null;
    const normalizedPath = url.pathname.replace(/\/+$/, '') || '/';
    if (normalizedPath === '/' || normalizedPath === '/jobs' || normalizedPath === '/about') {
      return `${normalizedPath}${url.search}${url.hash}`;
    }
  } catch {
    return null;
  }
  return null;
}

function ScrollAndRouteBridge() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    function handleLinkClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target =
        event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!target) return;
      const href = target.getAttribute('href');
      if (!href) return;
      const localRoute = resolveLocalRoute(href);
      if (!localRoute) return;

      event.preventDefault();
      if (localRoute === window.location.pathname) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      navigate(localRoute);
      window.scrollTo(0, 0);
    }

    document.addEventListener('click', handleLinkClick, true);
    return () => document.removeEventListener('click', handleLinkClick, true);
  }, [navigate]);

  return null;
}

function PageShell({ children, contact = false }: { children: ReactNode; contact?: boolean }) {
  return (
    <div className="relative isolate min-h-screen flex flex-col bg-white text-black">
      <Navbar />
      <div className="relative z-10 flex-1 w-full">{children}</div>
      <Footer contact={contact} />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ScrollAndRouteBridge />
      <Routes>
        <Route path="/jobs/advanced" element={<PageShell><FindJobs /></PageShell>} />
        <Route
          path="/"
          element={
            <Hero />
          }
        />
        <Route
          path="/jobs"
          element={
            <PageShell>
              <FindJobs />
            </PageShell>
          }
        />
        <Route
          path="/jobs/:slug/apply"
          element={
            <PageShell>
              <JobApply />
            </PageShell>
          }
        />
        <Route path="/about" element={<PageShell contact><About /></PageShell>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(<App />);
}

