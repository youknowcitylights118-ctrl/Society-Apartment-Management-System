import { jsPDF } from 'jspdf';

export function generateReceiptPDF({ userName, flatNo, amount, invoiceMonth, paymentId, paidAt }) {
  const doc = new jsPDF();
  doc.setFontSize(20);
  doc.text('SocietyHub - Payment Receipt', 20, 25);
  doc.setFontSize(11);
  doc.text(`Resident: ${userName}`, 20, 45);
  doc.text(`Flat: ${flatNo}`, 20, 55);
  doc.text(`Month: ${invoiceMonth}`, 20, 65);
  doc.text(`Amount: Rs. ${amount}`, 20, 75);
  doc.text(`Payment ID: ${paymentId}`, 20, 85);
  doc.text(`Paid on: ${new Date(paidAt).toLocaleString()}`, 20, 95);
  doc.text('Thank you for your payment.', 20, 115);
  return doc.output('arraybuffer');
}

export function generateInvoicePDF({ flatNo, amount, penalty, dueDate, month }) {
  const doc = new jsPDF();
  doc.setFontSize(20);
  doc.text('SocietyHub - Maintenance Invoice', 20, 25);
  doc.setFontSize(11);
  doc.text(`Flat: ${flatNo}`, 20, 45);
  doc.text(`Billing Month: ${month}`, 20, 55);
  doc.text(`Amount: Rs. ${amount}`, 20, 65);
  if (penalty > 0) doc.text(`Late Penalty: Rs. ${penalty}`, 20, 75);
  doc.text(`Due Date: ${new Date(dueDate).toLocaleDateString()}`, 20, 90);
  return doc.output('arraybuffer');
}
