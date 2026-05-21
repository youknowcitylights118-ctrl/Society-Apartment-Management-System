import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Card, { StatCard } from '../components/Card';
import Badge from '../components/Badge';
import { getSocket } from '../services/socket';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [toast, setToast] = useState(null);

  const load = () => api('/dashboard').then(setData).catch(console.error);

  useEffect(() => {
    load();
    const socket = getSocket();
    if (!socket) return;

    const showToast = (title, msg) => {
      setToast({ title, msg });
      setTimeout(() => setToast(null), 5000);
      load();
    };

    socket.on('visitor_arrived', (v) => showToast('Visitor Alert', `${v.name} at gate`));
    socket.on('complaint_updated', () => showToast('Complaint Update', 'A complaint was updated'));
    socket.on('payment_success', () => showToast('Payment', 'Payment successful'));
    socket.on('new_notice', (n) => showToast('New Notice', n.title));
    socket.on('poll_created', (p) => showToast('New Poll', p.title));

    return () => {
      socket.off('visitor_arrived');
      socket.off('complaint_updated');
      socket.off('payment_success');
      socket.off('new_notice');
      socket.off('poll_created');
    };
  }, []);

  if (!data) {
    return <div className="animate-pulse h-64 bg-slate-200 rounded-xl" />;
  }

  if (data.role === 'ADMIN') {
    const s = data.stats;
    return (
      <div>
        <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>
        {toast && (
          <div className="mb-4 p-4 bg-primary-50 border border-primary-200 rounded-lg">
            <strong>{toast.title}</strong>: {toast.msg}
          </div>
        )}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard label="Collection (Paid)" value={`Rs. ${s.totalCollection}`} color="green" />
          <StatCard label="Pending Invoices" value={s.pendingDues} color="orange" />
          <StatCard label="Open Complaints" value={s.openComplaints} color="red" />
          <StatCard label="Visitors Today" value={s.visitorsToday} color="blue" />
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <StatCard label="Active Polls" value={s.activePolls} />
          <StatCard label="Upcoming Bookings" value={s.upcomingBookings} />
          <StatCard label="Pending Approvals" value={s.pendingApprovals} color="orange" />
        </div>
        {s.pendingApprovals > 0 && (
          <Link to="/users" className="mt-4 inline-block text-primary-600 font-medium">
            Review pending residents →
          </Link>
        )}
      </div>
    );
  }

  if (data.role === 'SECURITY') {
    return (
      <div>
        <h1 className="text-2xl font-bold mb-6">Security Dashboard</h1>
        <StatCard label="Pending Approvals" value={data.stats.pendingApprovals} color="orange" />
        <Card title="Recent Visitors" className="mt-6">
          {data.recentVisitors?.length ? (
            <ul className="divide-y">
              {data.recentVisitors.map((v) => (
                <li key={v.id} className="py-3 flex justify-between">
                  <span>{v.name} → {v.flat?.unitNo}</span>
                  <Badge status={v.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-500">No visitors today</p>
          )}
        </Card>
        <Link to="/visitors" className="mt-4 inline-block px-4 py-2 bg-primary-600 text-white rounded-lg">
          Open Visitor Panel
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Welcome, {user.name}</h1>
      {user.resident?.flat && (
        <p className="text-slate-500 mb-6">Flat: {user.resident.flat.unitNo}</p>
      )}

      {toast && (
        <div className="mb-4 p-4 bg-primary-50 border border-primary-200 rounded-lg animate-pulse">
          <strong>{toast.title}</strong>: {toast.msg}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <Card title="Pending Dues">
          {data.pendingInvoices?.length ? (
            <ul className="space-y-2">
              {data.pendingInvoices.map((inv) => (
                <li key={inv.id} className="flex justify-between items-center">
                  <span>{inv.month}</span>
                  <span className="font-semibold">Rs. {Number(inv.amount) + Number(inv.penalty)}</span>
                  <Badge status={inv.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-slate-500">No pending dues</p>
          )}
          <Link to="/payments" className="text-primary-600 text-sm mt-3 inline-block font-medium">Pay via UPI QR →</Link>
        </Card>

        <Card title="Visitor Alerts">
          {data.visitorAlerts?.length ? (
            data.visitorAlerts.map((v) => (
              <div key={v.id} className="flex justify-between py-2 border-b">
                <span>{v.name} waiting</span>
                <Link to="/visitors" className="text-primary-600 text-sm">Approve</Link>
              </div>
            ))
          ) : (
            <p className="text-slate-500">No pending visitors</p>
          )}
        </Card>

        <Card title="Complaints">
          {data.complaints?.slice(0, 3).map((c) => (
            <div key={c.id} className="flex justify-between py-2 border-b text-sm">
              <span>{c.category}</span>
              <Badge status={c.status} />
            </div>
          ))}
          <Link to="/complaints" className="text-primary-600 text-sm mt-2 inline-block">View all →</Link>
        </Card>

        <Card title="Pinned Notices">
          {data.notices?.map((n) => (
            <div key={n.id} className="py-2 border-b">
              <p className="font-medium text-sm">{n.title}</p>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
