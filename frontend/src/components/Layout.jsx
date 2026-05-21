import { Link, Outlet, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navByRole = {
  RESIDENT: [
    { to: '/', label: 'Dashboard' },
    { to: '/payments', label: 'Payments' },
    { to: '/complaints', label: 'Complaints' },
    { to: '/visitors', label: 'Visitors' },
    { to: '/notices', label: 'Notices' },
    { to: '/polls', label: 'Polls' },
    { to: '/amenities', label: 'Amenities' },
  ],
  ADMIN: [
    { to: '/', label: 'Dashboard' },
    { to: '/payments', label: 'Billing' },
    { to: '/complaints', label: 'Complaints' },
    { to: '/visitors', label: 'Visitors' },
    { to: '/notices', label: 'Notices' },
    { to: '/polls', label: 'Polls' },
    { to: '/amenities', label: 'Amenities' },
    { to: '/users', label: 'Residents' },
  ],
  SECURITY: [
    { to: '/', label: 'Dashboard' },
    { to: '/visitors', label: 'Visitor Panel' },
  ],
  VENDOR: [
    { to: '/', label: 'Dashboard' },
    { to: '/complaints', label: 'My Tasks' },
  ],
};

export default function Layout() {
  const { user, loading, logout } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-10 w-10 border-4 border-primary-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  const nav = navByRole[user.role] || navByRole.RESIDENT;

  return (
    <div className="min-h-screen flex">
      <aside className="w-64 bg-primary-600 text-white flex flex-col shrink-0">
        <div className="p-6 border-b border-primary-500/50">
          <h1 className="text-xl font-bold">SocietyHub</h1>
          <p className="text-primary-100 text-sm mt-1">{user.name}</p>
          <span className="inline-block mt-2 text-xs bg-primary-500 px-2 py-0.5 rounded">
            {user.role}
          </span>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`block px-4 py-2.5 rounded-lg text-sm font-medium transition ${
                location.pathname === item.to
                  ? 'bg-white text-primary-700'
                  : 'text-white/90 hover:bg-primary-500'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <button
          onClick={logout}
          className="m-4 px-4 py-2 text-sm text-white/80 hover:text-white border border-primary-400 rounded-lg"
        >
          Logout
        </button>
      </aside>
      <main className="flex-1 overflow-auto">
        <div className="p-8 max-w-6xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
