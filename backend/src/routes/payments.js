import { Router } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import prisma from '../utils/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { generateReceiptPDF } from '../utils/pdf.js';
import { emitToUser } from '../sockets/index.js';

const router = Router();

router.get('/invoices', authenticate, async (req, res, next) => {
  try {
    let where = {};
    if (req.user.role === 'RESIDENT') {
      const resident = await prisma.resident.findUnique({ where: { userId: req.user.id } });
      if (!resident) return res.json({ invoices: [] });
      where = { flatId: resident.flatId };
    }

    const invoices = await prisma.invoice.findMany({
      where,
      include: { flat: true, payments: { orderBy: { createdAt: 'desc' }, take: 1 } },
      orderBy: { dueDate: 'desc' },
    });
    res.json({ invoices });
  } catch (err) {
    next(err);
  }
});

router.post('/invoices', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const { flatId, amount, dueDate, month, penalty } = req.body;
    const invoice = await prisma.invoice.create({
      data: {
        flatId,
        amount,
        dueDate: new Date(dueDate),
        month,
        penalty: penalty || 0,
        status: new Date(dueDate) < new Date() ? 'OVERDUE' : 'PENDING',
      },
      include: { flat: true },
    });
    res.status(201).json({ invoice });
  } catch (err) {
    next(err);
  }
});

router.post('/create-order', authenticate, async (req, res, next) => {
  try {
    const { invoiceId } = req.body;
    const invoice = await prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { flat: true },
    });
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
    if (invoice.status === 'PAID') return res.status(400).json({ error: 'Already paid' });

    if (req.user.role === 'RESIDENT') {
      const resident = await prisma.resident.findUnique({ where: { userId: req.user.id } });
      if (!resident || resident.flatId !== invoice.flatId) {
        return res.status(403).json({ error: 'This invoice is not for your flat' });
      }
    }

    const total = Number(invoice.amount) + Number(invoice.penalty);
    const orderId = `order_${crypto.randomBytes(8).toString('hex')}`;

    const existingPending = await prisma.payment.findFirst({
      where: { invoiceId, userId: req.user.id, status: 'pending' },
      orderBy: { createdAt: 'desc' },
    });

    const payment = existingPending
      ? existingPending
      : await prisma.payment.create({
          data: {
            invoiceId,
            userId: req.user.id,
            amount: total,
            razorpayOrderId: orderId,
            status: 'pending',
          },
        });

    const useRazorpay = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET;

    res.json({
      paymentId: payment.id,
      orderId: payment.razorpayOrderId || orderId,
      amount: total,
      currency: 'INR',
      keyId: useRazorpay ? process.env.RAZORPAY_KEY_ID : null,
      mock: !useRazorpay,
      invoice: { id: invoice.id, month: invoice.month, flat: invoice.flat.unitNo },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/verify', authenticate, async (req, res, next) => {
  try {
    const { paymentId, razorpayPaymentId, razorpayOrderId, razorpaySignature } = req.body;

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { invoice: { include: { flat: true } } },
    });
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    if (payment.userId !== req.user.id) {
      return res.status(403).json({ error: 'Not your payment' });
    }
    if (payment.status === 'success') {
      return res.status(400).json({ error: 'Payment already completed' });
    }

    const useRazorpay = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET;

    if (useRazorpay && razorpaySignature) {
      const body = `${razorpayOrderId}|${razorpayPaymentId}`;
      const expected = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(body)
        .digest('hex');
      if (expected !== razorpaySignature) {
        return res.status(400).json({ error: 'Invalid payment signature' });
      }
    }

    const paidAt = new Date();
    const [updatedPayment] = await prisma.$transaction([
      prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: 'success',
          razorpayPaymentId: razorpayPaymentId || `mock_${Date.now()}`,
          paidAt,
        },
      }),
      prisma.invoice.update({
        where: { id: payment.invoiceId },
        data: { status: 'PAID' },
      }),
    ]);

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        title: 'Payment Successful',
        message: `Rs. ${payment.amount} paid for ${payment.invoice.month}`,
        type: 'payment',
      },
    });

    emitToUser(req.user.id, 'payment_success', { payment: updatedPayment });

    res.json({
      success: true,
      payment: updatedPayment,
      receipt: {
        userName: user.name,
        flatNo: payment.invoice.flat.unitNo,
        amount: Number(payment.amount),
        month: payment.invoice.month,
        paymentId: updatedPayment.razorpayPaymentId,
        paidAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/history', authenticate, async (req, res, next) => {
  try {
    let where = {};
    if (req.user.role === 'RESIDENT') where = { userId: req.user.id };

    const payments = await prisma.payment.findMany({
      where,
      include: { invoice: { include: { flat: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

router.get('/receipt/:paymentId', async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.split(' ')[1] : req.query.token;
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    let payload;
    try {
      payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ error: 'Invalid token' });
    }

    const payment = await prisma.payment.findUnique({
      where: { id: req.params.paymentId },
      include: { invoice: { include: { flat: true } }, user: true },
    });
    if (!payment || payment.status !== 'success') {
      return res.status(404).json({ error: 'Receipt not found' });
    }
    if (payload.role !== 'ADMIN' && payment.userId !== payload.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const buffer = generateReceiptPDF({
      userName: payment.user.name,
      flatNo: payment.invoice.flat.unitNo,
      amount: Number(payment.amount),
      invoiceMonth: payment.invoice.month,
      paymentId: payment.razorpayPaymentId,
      paidAt: payment.paidAt,
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=receipt-${payment.id}.pdf`);
    res.send(Buffer.from(buffer));
  } catch (err) {
    next(err);
  }
});

export default router;
