import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import siteConfig from '../../config/siteConfig.js';
import { useAuth } from '../../hooks/index.js';
import { useTheme } from '../../context/ThemeContext.jsx';
import { listNotifications } from '../../services/api.js';
import Button from '../ui/Button.jsx';
import { BellIcon, MenuIcon, MoonIcon, MountainLogoIcon, SearchIcon, SunIcon } from '../ui/Icons.jsx';

const ROLE_DASHBOARD = {
  traveller: '/traveller/dashboard',
  provider: '/provider/dashboard',
  admin: '/admin/dashboard',
};

const PUBLIC_LINKS = [
  { to: '/destinations', label: 'Explore' },
  { to: '/packages', label: 'Packages' },
  { to: '/about', label: 'About' },
];

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) return setUnreadCount(0);
    listNotifications({ limit: 1 })
      .then((res) => setUnreadCount(res.meta?.unreadCount || 0))
      .catch(() => {});
  }, [isAuthenticated]);

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/login');
  };

  const initials = (user?.name || 'W')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-subtle-border bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2 font-display text-xl font-extrabold text-ink">
            <MountainLogoIcon className="h-6 w-7 text-primary" />
            <span>{siteConfig.brandName}.</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {PUBLIC_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    isActive ? 'text-primary font-semibold' : 'text-muted hover:text-ink'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/destinations"
            aria-label="Search destinations"
            className="hidden h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-canvas hover:text-ink sm:flex"
          >
            <SearchIcon />
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-subtle-border bg-canvas text-ink transition-colors hover:border-primary"
          >
            {isDark ? <SunIcon className="h-4 w-4 text-accent" /> : <MoonIcon className="h-4 w-4" />}
          </button>

          {isAuthenticated && user ? (
            <>
              <Link
                to="/notifications"
                aria-label="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-subtle-border bg-canvas text-ink transition-colors hover:border-primary"
              >
                <BellIcon />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-slate-950">
                    {unreadCount}
                  </span>
                )}
              </Link>

              <Link
                to={ROLE_DASHBOARD[user.role] || '/'}
                className="hidden items-center gap-2 rounded-full border border-subtle-border bg-canvas py-1 pl-1 pr-3 text-xs font-semibold text-ink transition-colors hover:border-primary sm:flex"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">
                    {initials}
                  </span>
                )}
                <span>Dashboard</span>
              </Link>

              <Button variant="outline" size="sm" onClick={handleLogout} className="hidden rounded-full sm:inline-flex">
                Logout
              </Button>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="px-3 py-1.5 text-sm font-medium text-ink hover:text-primary">
                Login
              </Link>
              <Link to="/register">
                <Button
                  size="sm"
                  className="rounded-full dark:bg-accent dark:text-slate-950 dark:hover:bg-accent-hover"
                >
                  Register
                </Button>
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-subtle-border text-ink md:hidden"
          >
            <MenuIcon />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-subtle-border bg-surface px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {PUBLIC_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-ink hover:bg-canvas"
              >
                {item.label}
              </Link>
            ))}
            {isAuthenticated && user ? (
              <>
                <Link
                  to={ROLE_DASHBOARD[user.role] || '/'}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-canvas"
                >
                  Dashboard ({user.name})
                </Link>
                <Button variant="outline" size="sm" onClick={handleLogout} className="mt-2">
                  Logout
                </Button>
              </>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" size="sm" className="w-full">Login</Button>
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  <Button size="sm" className="w-full">Register</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
