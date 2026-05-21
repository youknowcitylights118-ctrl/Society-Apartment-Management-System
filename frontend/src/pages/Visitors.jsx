import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Badge from '../components/Badge';

export default function Visitors() {
  const { user } = useAuth();
  const [visitors, setVisitors] = useState([]);
  const [flats, setFlats] = useState([]);
  const [form, setForm] = useState({
    flatId: '', name: '', phone: '', purpose: '', isDelivery: false,
  });

  const load = () => api('/visitors').then((d) => setVisitors(d.visitors));

  useEffect(() => {
    load();
    if (['SECURITY', 'ADMIN'].includes(user.role)) {
      api('/auth/flats').then((d) => setFlats(d.flats));
    }
  }, [user.role]);

  const registerVisitor = async (e) => {
    e.preventDefault();
    await api('/visitors', { method: 'POST', body: JSON.stringify(form) });
    setForm({ flatId: '', name: '', phone: '', purpose: '', isDelivery: false });
    load();
  };

  const approve = async (id, action) => {
    await api(`/visitors/${id}/approve`, {
      method: 'PATCH',
      body: JSON.stringify({ action }),
    });
    load();
  };

  const checkout = async (id) => {
    await api(`/visitors/${id}/checkout`, { method: 'PATCH' });
    load();
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">
        {user.role === 'SECURITY' ? 'Visitor Management Panel' : 'Visitors'}
      </h1>

      {['SECURITY', 'ADMIN'].includes(user.role) && (
        <Card title="Register New Visitor" className="mb-6">
          <form onSubmit={registerVisitor} className="grid md:grid-cols-2 gap-4">
            <select
              value={form.flatId}
              onChange={(e) => setForm({ ...form, flatId: e.target.value })}
              className="border rounded-lg px-3 py-2"
              required
            >
              <option value="">Select flat</option>
              {flats.map((f) => (
                <option key={f.id} value={f.id}>{f.block}-{f.unitNo}</option>
              ))}
            </select>
            <input
              placeholder="Visitor name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="border rounded-lg px-3 py-2"
              required
            />
            <input
              placeholder="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="border rounded-lg px-3 py-2"
            />
            <input
              placeholder="Purpose"
              value={form.purpose}
              onChange={(e) => setForm({ ...form, purpose: e.target.value })}
              className="border rounded-lg px-3 py-2"
            />
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isDelivery}
                onChange={(e) => setForm({ ...form, isDelivery: e.target.checked })}
              />
              Delivery
            </label>
            <button type="submit" className="md:col-span-2 py-2 bg-primary-600 text-white rounded-lg">
              Register Visitor
            </button>
          </form>
        </Card>
      )}

      <Card title="Visitor Log">
        <div className="space-y-3">
          {visitors.map((v) => (
            <div key={v.id} className="flex flex-wrap justify-between items-center py-3 border-b gap-2">
              <div>
                <p className="font-medium">{v.name}</p>
                <p className="text-sm text-slate-500">
                  Flat {v.flat?.unitNo} · {v.purpose || 'Visit'}
                  {v.qrCode && <span className="ml-2 font-mono text-xs bg-slate-100 px-1 rounded">{v.qrCode}</span>}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge status={v.status} />
                {user.role === 'RESIDENT' && v.status === 'PENDING' && (
                  <>
                    <button onClick={() => approve(v.id, 'approve')} className="text-xs px-2 py-1 bg-green-600 text-white rounded">Approve</button>
                    <button onClick={() => approve(v.id, 'reject')} className="text-xs px-2 py-1 bg-red-600 text-white rounded">Reject</button>
                  </>
                )}
                {['SECURITY', 'ADMIN'].includes(user.role) && v.status === 'APPROVED' && (
                  <button onClick={() => checkout(v.id)} className="text-xs px-2 py-1 bg-slate-600 text-white rounded">Check Out</button>
                )}
              </div>
            </div>
          ))}
          {!visitors.length && <p className="text-slate-500">No visitors</p>}
        </div>
      </Card>
    </div>
  );
}
