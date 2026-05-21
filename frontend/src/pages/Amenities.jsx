import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Badge from '../components/Badge';
export default function Amenities() {
  const [amenities, setAmenities] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [form, setForm] = useState({
    amenityId: '', date: '', startTime: '10:00', endTime: '12:00',
  });

  const load = async () => {
    const [a, b] = await Promise.all([
      api('/amenities'),
      api('/amenities/bookings'),
    ]);
    setAmenities(a.amenities);
    setBookings(b.bookings);
  };

  useEffect(() => { load(); }, []);

  const book = async (e) => {
    e.preventDefault();
    await api('/amenities/bookings', { method: 'POST', body: JSON.stringify(form) });
    setForm({ amenityId: '', date: '', startTime: '10:00', endTime: '12:00' });
    load();
  };

  const cancel = async (id) => {
    await api(`/amenities/bookings/${id}/cancel`, { method: 'PATCH' });
    load();
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Amenity Booking</h1>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {amenities.map((a) => (
          <div key={a.id} className="bg-white rounded-xl border p-5">
            <h3 className="font-semibold">{a.name}</h3>
            <p className="text-sm text-slate-500 mt-1">{a.description}</p>
            <p className="text-xs text-slate-400 mt-2">
              Max {a.maxHours}h · {a.openTime}–{a.closeTime}
              {a.isPaid && ` · Rs.${a.pricePerHour}/hr`}
            </p>
          </div>
        ))}
      </div>

      {amenities.some((a) => a.isPaid) && (
        <Card title="Pay for Paid Amenities (UPI)" className="mb-6">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <img src="/payment-qr.png" alt="UPI QR" className="w-32 h-32 border-2 border-primary-200 rounded-xl p-2" />
            <p className="text-sm text-slate-600">
              For paid amenities (Pool, Party Hall), pay via this QR after booking. Mention amenity name in payment note.
            </p>
          </div>
        </Card>
      )}

      <Card title="Book Amenity" className="mb-6">
        <form onSubmit={book} className="grid md:grid-cols-4 gap-4">
          <select
            value={form.amenityId}
            onChange={(e) => setForm({ ...form, amenityId: e.target.value })}
            className="border rounded-lg px-3 py-2"
            required
          >
            <option value="">Select amenity</option>
            {amenities.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="border rounded-lg px-3 py-2"
            required
          />
          <input
            type="time"
            value={form.startTime}
            onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            className="border rounded-lg px-3 py-2"
          />
          <input
            type="time"
            value={form.endTime}
            onChange={(e) => setForm({ ...form, endTime: e.target.value })}
            className="border rounded-lg px-3 py-2"
          />
          <button type="submit" className="md:col-span-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600">
            Book Slot
          </button>
        </form>
      </Card>

      <Card title="My Bookings">
        {bookings.length ? (
          <ul className="divide-y">
            {bookings.map((b) => (
              <li key={b.id} className="py-3 flex justify-between items-center">
                <div>
                  <span className="font-medium">{b.amenity?.name}</span>
                  <span className="text-slate-500 text-sm ml-2">
                    {new Date(b.date).toLocaleDateString()} {b.startTime}–{b.endTime}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge status={b.status} />
                  {b.status === 'CONFIRMED' && new Date(b.date) >= new Date() && (
                    <button onClick={() => cancel(b.id)} className="text-xs text-red-600">Cancel</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate-500">No bookings</p>
        )}
      </Card>
    </div>
  );
}
