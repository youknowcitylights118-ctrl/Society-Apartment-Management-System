import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Card from '../components/Card';
import Badge from '../components/Badge';
import PaymentQRModal from '../components/PaymentQRModal';

export default function Payments() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState([]);
  const [history, setHistory] = useState([]);
  const [flats, setFlats] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [qrModal, setQrModal] = useState(null);
  const [newInv, setNewInv] = useState({ flatId: '', amount: 3500, month: 'June 2026', dueDate: '' });

  const load = async () => {
    try {
      const [inv, hist] = await Promise.all([
        api('/payments/invoices'),
        api('/payments/history'),
      ]);
      setInvoices(inv.invoices);
      setHistory(hist.payments);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
    if (user?.role === 'ADMIN') {
      api('/auth/flats').then((d) => setFlats(d.flats)).catch(() => {});
    }
  }, [user?.role]);

  const startPayment = async (invoice) => {
    setError('');
    setMessage('');
    try {
      const order = await api('/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({ invoiceId: invoice.id }),
      });

      const total = Number(invoice.amount) + Number(invoice.penalty || 0);
      setQrModal({
        paymentId: order.paymentId,
        orderId: order.orderId,
        amount: total,
        month: invoice.month,
        flat: invoice.flat?.unitNo,
        mock: order.mock,
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const confirmPayment = async () => {
    if (!qrModal) return;
    setConfirming(true);
    setError('');
    try {
      await api('/payments/verify', {
        method: 'POST',
        body: JSON.stringify({
          paymentId: qrModal.paymentId,
          razorpayOrderId: qrModal.orderId,
          razorpayPaymentId: `upi_${Date.now()}`,
        }),
      });
      setMessage('Payment recorded successfully! Receipt available in history.');
      setQrModal(null);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setConfirming(false);
    }
  };

  const createInvoice = async (e) => {
    e.preventDefault();
    try {
      await api('/payments/invoices', { method: 'POST', body: JSON.stringify(newInv) });
      setMessage('Invoice created');
      setNewInv({ flatId: '', amount: 3500, month: 'June 2026', dueDate: '' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const downloadReceipt = async (paymentId) => {
    const token = localStorage.getItem('token');
    const base = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    try {
      const res = await fetch(`${base}/payments/receipt/${paymentId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to download receipt');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `receipt-${paymentId}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">
        {user?.role === 'ADMIN' ? 'Billing & Payments' : 'Maintenance Payments'}
      </h1>

      {message && (
        <div className="mb-4 p-3 bg-green-50 text-green-700 border border-green-200 rounded-lg">{message}</div>
      )}
      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded-lg">{error}</div>
      )}

      {user?.role === 'ADMIN' && (
        <Card title="Generate Invoice" className="mb-6">
          <form onSubmit={createInvoice} className="grid md:grid-cols-4 gap-4">
            <select
              value={newInv.flatId}
              onChange={(e) => setNewInv({ ...newInv, flatId: e.target.value })}
              className="border rounded-lg px-3 py-2"
              required
            >
              <option value="">Select flat</option>
              {flats.map((f) => (
                <option key={f.id} value={f.id}>{f.unitNo}</option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Amount"
              value={newInv.amount}
              onChange={(e) => setNewInv({ ...newInv, amount: +e.target.value })}
              className="border rounded-lg px-3 py-2"
            />
            <input
              type="text"
              placeholder="Month"
              value={newInv.month}
              onChange={(e) => setNewInv({ ...newInv, month: e.target.value })}
              className="border rounded-lg px-3 py-2"
            />
            <input
              type="date"
              value={newInv.dueDate}
              onChange={(e) => setNewInv({ ...newInv, dueDate: e.target.value })}
              className="border rounded-lg px-3 py-2"
              required
            />
            <button type="submit" className="md:col-span-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600">
              Create Invoice
            </button>
          </form>
        </Card>
      )}

      {user?.role === 'RESIDENT' && (
        <Card title="Pay via UPI QR" className="mb-6">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <img
              src="/payment-qr.png"
              alt="Society UPI QR"
              className="w-40 h-40 object-contain border-2 border-primary-200 rounded-xl p-2"
            />
            <div>
              <p className="text-slate-600 text-sm">
                Scan this QR to pay maintenance dues. Select an invoice below and tap <strong>Pay Now</strong> to see the exact amount.
              </p>
            </div>
          </div>
        </Card>
      )}

      <Card title="Invoices">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 border-b">
                <th className="pb-2">Flat</th>
                <th>Month</th>
                <th>Amount</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id} className="border-b">
                  <td className="py-3">{inv.flat?.unitNo}</td>
                  <td>{inv.month}</td>
                  <td>Rs. {Number(inv.amount) + Number(inv.penalty || 0)}</td>
                  <td><Badge status={inv.status} /></td>
                  <td>
                    {user?.role === 'RESIDENT' && inv.status !== 'PAID' && (
                      <button
                        onClick={() => startPayment(inv)}
                        className="px-3 py-1 bg-primary-500 text-white text-xs rounded-lg hover:bg-primary-600"
                      >
                        Pay Now
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!invoices.length && <p className="text-slate-500 py-4">No invoices found</p>}
        </div>
      </Card>

      <Card title="Payment History" className="mt-6">
        {history.length ? (
          <ul className="divide-y">
            {history.map((p) => (
              <li key={p.id} className="py-3 flex justify-between items-center">
                <div>
                  <span className="font-medium">{p.invoice?.month}</span>
                  <span className="text-slate-500 ml-2">Flat {p.invoice?.flat?.unitNo}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span>Rs. {p.amount}</span>
                  <Badge status={p.status === 'success' ? 'PAID' : 'PENDING'} />
                  {p.status === 'success' && (
                    <button
                      onClick={() => downloadReceipt(p.id)}
                      className="text-xs text-primary-600 hover:underline"
                    >
                      Receipt
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate-500">No payments yet</p>
        )}
      </Card>

      <PaymentQRModal
        open={!!qrModal}
        onClose={() => !confirming && setQrModal(null)}
        amount={qrModal?.amount}
        title="Pay Maintenance"
        subtitle={qrModal ? `${qrModal.month} · Flat ${qrModal.flat}` : ''}
        onConfirm={confirmPayment}
        confirming={confirming}
      />
    </div>
  );
}
