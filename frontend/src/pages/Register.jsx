import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', flatId: '' });
  const [flats, setFlats] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/flats/available`)
      .then((r) => r.json())
      .then((d) => setFlats(d.flats))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const u = await register({ ...form, role: 'RESIDENT' });
      setMessage(u.isApproved ? 'Registered!' : 'Registered! Await admin approval.');
      setTimeout(() => navigate('/'), 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-400 to-primary-500 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
        <h1 className="text-2xl font-bold">Register as Resident</h1>
        <p className="text-slate-500 mt-1 mb-6">Join your society portal</p>

        {error && <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>}
        {message && <div className="mb-4 p-3 bg-green-50 text-green-700 rounded-lg text-sm">{message}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {['name', 'email', 'phone', 'password'].map((field) => (
            <div key={field}>
              <label className="block text-sm font-medium capitalize mb-1">{field}</label>
              <input
                type={field === 'password' ? 'password' : field === 'email' ? 'email' : 'text'}
                value={form[field]}
                onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                className="w-full px-4 py-2.5 border rounded-lg outline-none focus:ring-2 focus:ring-primary-500"
                required={field !== 'phone'}
              />
            </div>
          ))}
          <div>
            <label className="block text-sm font-medium mb-1">Flat / Unit</label>
            <select
              value={form.flatId}
              onChange={(e) => setForm({ ...form, flatId: e.target.value })}
              className="w-full px-4 py-2.5 border rounded-lg"
              required
            >
              <option value="">Select flat</option>
              {flats.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.block ? `${f.block}-` : ''}{f.unitNo}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" disabled={loading} className="w-full py-2.5 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600">
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>
        <p className="mt-4 text-center text-sm">
          <Link to="/login" className="text-primary-600">Back to login</Link>
        </p>
      </div>
    </div>
  );
}
