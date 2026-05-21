import { useEffect, useState } from 'react';
import { api } from '../services/api';
import Card from '../components/Card';

export default function Users() {
  const [users, setUsers] = useState([]);

  const load = () => api('/auth/users').then((d) => setUsers(d.users));

  useEffect(() => { load(); }, []);

  const approve = async (id) => {
    await api(`/auth/users/${id}/approve`, { method: 'PATCH' });
    load();
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Resident Management</h1>
      <Card>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500 border-b">
              <th className="pb-2">Name</th>
              <th>Email</th>
              <th>Flat</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {users.filter((u) => u.role === 'RESIDENT').map((u) => (
              <tr key={u.id} className="border-b">
                <td className="py-3">{u.name}</td>
                <td>{u.email}</td>
                <td>{u.resident?.flat?.unitNo || '—'}</td>
                <td>
                  <span className={`text-xs px-2 py-0.5 rounded ${u.isApproved ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                    {u.isApproved ? 'Approved' : 'Pending'}
                  </span>
                </td>
                <td>
                  {!u.isApproved && (
                    <button
                      onClick={() => approve(u.id)}
                      className="text-xs px-3 py-1 bg-primary-600 text-white rounded"
                    >
                      Approve
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
