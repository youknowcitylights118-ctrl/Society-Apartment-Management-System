import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { role, id } = req.user;

    if (role === 'ADMIN') {
      const [invoices, complaints, visitors, polls, bookings, residents] = await Promise.all([
        prisma.invoice.findMany(),
        prisma.complaint.count({ where: { status: { in: ['OPEN', 'ASSIGNED', 'IN_PROGRESS'] } } }),
        prisma.visitor.count({ where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } }),
        prisma.poll.count({ where: { deadline: { gte: new Date() } } }),
        prisma.booking.count({ where: { status: 'CONFIRMED', date: { gte: new Date() } } }),
        prisma.user.count({ where: { role: 'RESIDENT', isApproved: false } }),
      ]);

      const paid = invoices.filter((i) => i.status === 'PAID');
      const pending = invoices.filter((i) => i.status !== 'PAID');
      const collection = paid.reduce((s, i) => s + Number(i.amount), 0);

      return res.json({
        role: 'ADMIN',
        stats: {
          totalCollection: collection,
          pendingDues: pending.length,
          openComplaints: complaints,
          visitorsToday: visitors,
          activePolls: polls,
          upcomingBookings: bookings,
          pendingApprovals: residents,
        },
      });
    }

    if (role === 'SECURITY') {
      const [pending, today] = await Promise.all([
        prisma.visitor.count({ where: { status: 'PENDING' } }),
        prisma.visitor.findMany({
          where: { createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) } },
          include: { flat: true },
          orderBy: { createdAt: 'desc' },
          take: 10,
        }),
      ]);
      return res.json({ role: 'SECURITY', stats: { pendingApprovals: pending }, recentVisitors: today });
    }

    const resident = await prisma.resident.findUnique({
      where: { userId: id },
      include: { flat: true },
    });

    const flatId = resident?.flatId;

    const [pendingInvoices, complaints, bookings, notices, polls, visitors, notifications] =
      await Promise.all([
        flatId
          ? prisma.invoice.findMany({
              where: { flatId, status: { not: 'PAID' } },
              orderBy: { dueDate: 'asc' },
              take: 3,
            })
          : [],
        prisma.complaint.findMany({
          where: role === 'VENDOR' ? { assignedTo: id } : { residentId: id },
          orderBy: { updatedAt: 'desc' },
          take: 5,
        }),
        prisma.booking.findMany({
          where: { userId: id, status: 'CONFIRMED', date: { gte: new Date() } },
          include: { amenity: true },
          take: 3,
        }),
        prisma.notice.findMany({
          where: { isPinned: true },
          orderBy: { createdAt: 'desc' },
          take: 3,
        }),
        prisma.poll.findMany({
          where: { deadline: { gte: new Date() } },
          take: 3,
          include: { options: true },
        }),
        flatId
          ? prisma.visitor.findMany({
              where: { flatId, status: 'PENDING' },
              orderBy: { createdAt: 'desc' },
            })
          : [],
        prisma.notification.findMany({
          where: { userId: id, isRead: false },
          orderBy: { createdAt: 'desc' },
          take: 10,
        }),
      ]);

    res.json({
      role: role === 'VENDOR' ? 'VENDOR' : 'RESIDENT',
      pendingInvoices,
      complaints,
      bookings,
      notices,
      polls,
      visitorAlerts: visitors,
      notifications,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/notifications', authenticate, async (req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/read-all', authenticate, async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, isRead: false },
      data: { isRead: true },
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
