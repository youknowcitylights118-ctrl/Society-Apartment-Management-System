import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';

const categories = ['GENERAL', 'EMERGENCY', 'MAINTENANCE', 'EVENTS'];

export default function Notices() {
  const { user } = useAuth();
  const [notices, setNotices] = useState([]);
  const [form, setForm] = useState({ title: '', content: '', category: 'GENERAL', isPinned: false });
  const [showForm, setShowForm] = useState(false);

  const load = () => api('/notices').then((d) => setNotices(d.notices));

  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    await api('/notices', { method: 'POST', body: JSON.stringify(form) });
    setForm({ title: '', content: '', category: 'GENERAL', isPinned: false });
    setShowForm(false);
    load();
  };

  const categoryColor = {
    EMERGENCY: 'border-l-red-500',
    MAINTENANCE: 'border-l-orange-500',
    EVENTS: 'border-l-green-500',
    GENERAL: 'border-l-primary-500',
  };

  return (
    <div>
      <div className="flex justify-between mb-6">
        <h1 className="text-2xl font-bold">Community Notices</h1>
        {user.role === 'ADMIN' && (
          <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm">
            {showForm ? 'Cancel' : 'Publish Notice'}
          </button>
        )}
      </div>

      {showForm && (
        <Card className="mb-6">
          <form onSubmit={submit} className="space-y-4">
            <input
              placeholder="Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
              required
            />
            <textarea
              placeholder="Content"
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="w-full border rounded-lg px-3 py-2 h-32"
              required
            />
            <div className="flex gap-4">
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="border rounded-lg px-3 py-2"
              >
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.isPinned}
                  onChange={(e) => setForm({ ...form, isPinned: e.target.checked })}
                />
                Pin notice
              </label>
            </div>
            <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg">Publish</button>
          </form>
        </Card>
      )}

      <div className="space-y-4">
        {notices.map((n) => (
          <div
            key={n.id}
            className={`bg-white rounded-xl border border-slate-200 border-l-4 p-6 ${categoryColor[n.category]}`}
          >
            <div className="flex justify-between items-start">
              <h3 className="font-semibold text-lg">{n.title}</h3>
              <div className="flex gap-2">
                {n.isPinned && <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded">Pinned</span>}
                <span className="text-xs bg-slate-100 px-2 py-0.5 rounded">{n.category}</span>
              </div>
            </div>
            <p className="text-slate-600 mt-2 whitespace-pre-wrap">{n.content}</p>
            <p className="text-xs text-slate-400 mt-3">{new Date(n.createdAt).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
