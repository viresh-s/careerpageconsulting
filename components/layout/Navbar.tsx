import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { List, X } from '@phosphor-icons/react';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'Find Jobs', to: '/jobs' },
  { label: 'About', to: '/about' },
] as const;

const RECRUIT_PILL_CLASS =
  'inline-flex items-center justify-center rounded-full bg-black text-white font-medium transition-colors hover:bg-gray-800 recruit-gradient px-4 py-2.5 text-sm';

function isCurrentRoute(pathname: string, to: string): boolean {
  if (to === '/') return pathname === '/';
  return pathname === to || pathname.startsWith(`${to}/`);
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const visibleItems = NAV_ITEMS.filter(
    ({ to }) => !isCurrentRoute(pathname, to)
  );

  const navLinks = visibleItems.map(({ label, to }) => (
    <Link
      key={to}
      to={to}
      data-cursor-pill=""
      className="text-sm text-gray-700 hover:text-black"
    >
      {label}
    </Link>
  ));

  return (
    <header
      style={{ opacity: 0, animationDelay: '0.1s' }}
      className="animate-fade-in-up relative z-30 w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-2"
    >
      <Link
        to="/"
        data-cursor-pill=""
        className="inline-flex items-center gap-2 font-semibold text-lg tracking-tight shrink-0"
      >
        <img src="/assets/careerpage.svg" className="w-32 sm:w-36 lg:w-44" alt="CareerPage Consulting" />
      </Link>

      <nav aria-label="Primary" className="hidden md:flex gap-8">
        {navLinks}
      </nav>

      <div className="flex items-center gap-2 sm:gap-6">
        <a
          data-native-cursor=""
          className={RECRUIT_PILL_CLASS}
          href="https://recruitintell.com/"
          target="_blank"
          rel="noreferrer"
        >
          RecruitIntell
        </a>
        <button
          type="button"
          className="md:hidden grid h-10 w-10 place-items-center rounded-xl text-slate-800 transition-colors hover:bg-slate-100"
          aria-controls="mobile-nav"
          aria-expanded={open}
          aria-label="Navigation"
          onClick={() => setOpen((prev) => !prev)}
        >
          {open ? <X size={22} /> : <List size={22} />}
        </button>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          aria-label="Mobile"
          className="md:hidden absolute top-full inset-x-4 mt-1 p-3 grid gap-1 bg-white border border-slate-200 rounded-2xl shadow-xl"
        >
          {visibleItems.map(({ label, to }) => (
            <Link
              key={to}
              to={to}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100"
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
