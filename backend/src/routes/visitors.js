import { Router } from 'express';
import { z } from 'zod';
import { v4 as uuidv4 } from 'uuid';
import prisma from '../utils/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { emitToFlat, emitToUser } from '../sockets/index.js';

const router = Router();

const createSchema = z.object({
  flatId: z.string().uuid(),
  name: z.string().min(2),
  phone: z.string().optional(),
  purpose: z.string().optional(),
  vehicleNo: z.string().optional(),
  isDelivery: z.boolean().optional(),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    let where = {};
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { resident: true },
    });

    if (req.user.role === 'RESIDENT' && user.resident) {
      where = { flatId: user.resident.flatId };
    }

    const visitors = await prisma.visitor.findMany({
      where,
      include: { flat: true, approvedBy: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ visitors });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('SECURITY', 'ADMIN'), async (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    const qrCode = `SH-${uuidv4().slice(0, 8).toUpperCase()}`;

    const visitor = await prisma.visitor.create({
      data: { ...data, qrCode, status: 'PENDING' },
      include: { flat: true },
    });

    const residents = await prisma.resident.findMany({
      where: { flatId: data.flatId },
      include: { user: true },
    });

    for (const r of residents) {
      await prisma.notification.create({
        data: {
          userId: r.userId,
          title: 'Visitor at Gate',
          message: `${data.name} is waiting for approval`,
          type: 'visitor',
        },
      });
      emitToUser(r.userId, 'visitor_arrived', visitor);
    }

    emitToFlat(data.flatId, 'visitor_arrived', visitor);
    res.status(201).json({ visitor });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/approve', authenticate, async (req, res, next) => {
  try {
    const { action } = req.body;
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'action must be approve or reject' });
    }

    const visitor = await prisma.visitor.findUnique({
      where: { id: req.params.id },
      include: { flat: true },
    });
    if (!visitor) return res.status(404).json({ error: 'Visitor not found' });

    if (req.user.role === 'RESIDENT') {
      const resident = await prisma.resident.findUnique({ where: { userId: req.user.id } });
      if (!resident || resident.flatId !== visitor.flatId) {
        return res.status(403).json({ error: 'Not your flat visitor' });
      }
    } else if (!['SECURITY', 'ADMIN'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Not allowed' });
    }

    const status = action === 'approve' ? 'APPROVED' : 'REJECTED';
    const updated = await prisma.visitor.update({
      where: { id: req.params.id },
      data: {
        status,
        approvedById: req.user.id,
        ...(action === 'approve' && { checkInAt: new Date() }),
      },
      include: { flat: true },
    });

    emitToFlat(visitor.flatId, 'visitor_arrived', updated);
    res.json({ visitor: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/checkout', authenticate, authorize('SECURITY', 'ADMIN'), async (req, res, next) => {
  try {
    const updated = await prisma.visitor.update({
      where: { id: req.params.id },
      data: { status: 'CHECKED_OUT', checkOutAt: new Date() },
    });
    res.json({ visitor: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
