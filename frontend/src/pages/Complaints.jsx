import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Badge from '../components/Badge';

export default function Complaints() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [form, setForm] = useState({ category: '', description: '' });
  const [showForm, setShowForm] = useState(false);

  const load = () =>
    api('/complaints').then((d) => {
      setComplaints(d.complaints);
      setCategories(d.categories);
    });

  useEffect(() => {
    load();
    if (user.role === 'ADMIN') {
      api('/complaints/vendors').then((d) => setVendors(d.vendors));
    }
  }, [user.role]);

  const submit = async (e) => {
    e.preventDefault();
    await api('/complaints', { method: 'POST', body: JSON.stringify(form) });
    setForm({ category: '', description: '' });
    setShowForm(false);
    load();
  };

  const updateStatus = async (id, status, assignedTo) => {
    await api(`/complaints/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        ...(status && { status }),
        ...(assignedTo && { assignedTo }),
      }),
    });
    load();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Complaints</h1>
        {['RESIDENT', 'ADMIN'].includes(user.role) && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm"
          >
            {showForm ? 'Cancel' : 'Raise Complaint'}
          </button>
        )}
      </div>

      {showForm && (
        <Card className="mb-6">
          <form onSubmit={submit} className="space-y-4">
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full border rounded-lg px-3 py-2"
              required
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the issue (min 10 chars)"
              className="w-full border rounded-lg px-3 py-2 h-24"
              required
              minLength={10}
            />
            <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg">
              Submit
            </button>
          </form>
        </Card>
      )}

      <div className="space-y-4">
        {complaints.map((c) => (
          <Card key={c.id}>
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold">{c.category}</h3>
                <p className="text-slate-600 text-sm mt-1">{c.description}</p>
                {c.resident && (
                  <p className="text-xs text-slate-400 mt-2">By: {c.resident.name}</p>
                )}
                {c.assignee && (
                  <p className="text-xs text-slate-400">Assigned: {c.assignee.name}</p>
                )}
              </div>
              <Badge status={c.status} />
            </div>

            {user.role === 'ADMIN' && (
              <div className="mt-4 flex flex-wrap gap-2">
                <select
                  className="text-xs border rounded px-2 py-1"
                  onChange={(e) => e.target.value && updateStatus(c.id, null, e.target.value)}
                  defaultValue=""
                >
                  <option value="">Assign vendor</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
                {['ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'].map((s) => (
                  <button
                    key={s}
                    onClick={() => updateStatus(c.id, s)}
                    className="text-xs px-2 py-1 bg-slate-100 rounded hover:bg-slate-200"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {user.role === 'VENDOR' && c.assignedTo === user.id && (
              <div className="mt-4 flex gap-2">
                {['IN_PROGRESS', 'RESOLVED'].map((s) => (
                  <button
                    key={s}
                    onClick={() => updateStatus(c.id, s)}
                    className="text-xs px-3 py-1 bg-primary-100 text-primary-700 rounded"
                  >
                    Mark {s}
                  </button>
                ))}
              </div>
            )}
          </Card>
        ))}
        {!complaints.length && <p className="text-slate-500">No complaints found</p>}
      </div>
    </div>
  );
}
