export default function PaymentQRModal({ open, onClose, amount, title, subtitle, onConfirm, confirming }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full overflow-hidden border border-primary-200">
        <div className="bg-primary-500 px-6 py-4 text-white">
          <h2 className="text-lg font-semibold">{title || 'Pay via UPI'}</h2>
          {subtitle && <p className="text-sm text-white/90 mt-1">{subtitle}</p>}
        </div>

        <div className="p-6 text-center">
          <p className="text-3xl font-bold text-primary-700 mb-1">Rs. {amount}</p>
          <p className="text-sm text-slate-500 mb-5">Scan with any UPI app (GPay, PhonePe, Paytm, etc.)</p>

          <div className="inline-block p-3 bg-white border-2 border-primary-200 rounded-xl shadow-sm">
            <img
              src="/payment-qr.png"
              alt="UPI payment QR code"
              className="w-56 h-56 object-contain mx-auto"
            />
          </div>

          <p className="text-xs text-slate-400 mt-4">
            After paying, click below to confirm. Admin will verify the transaction.
          </p>
        </div>

        <div className="flex gap-3 px-6 pb-6">
          <button
            type="button"
            onClick={onClose}
            disabled={confirming}
            className="flex-1 py-2.5 border border-slate-300 rounded-lg text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={confirming}
            className="flex-1 py-2.5 bg-primary-500 text-white rounded-lg font-medium hover:bg-primary-600 disabled:opacity-50"
          >
            {confirming ? 'Confirming...' : "I've Paid"}
          </button>
        </div>
      </div>
    </div>
  );
}
