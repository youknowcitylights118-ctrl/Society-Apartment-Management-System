import { Router } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { emitToUser, emitToAll } from '../sockets/index.js';

const router = Router();

const CATEGORIES = ['Plumbing', 'Electrical', 'Cleaning', 'Lift issues', 'Water supply', 'Parking'];

const createSchema = z.object({
  category: z.string(),
  description: z.string().min(10),
  imageUrl: z.string().optional(),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const { role, id } = req.user;
    let where = {};

    if (role === 'RESIDENT') where = { residentId: id };
    else if (role === 'VENDOR') where = { assignedTo: id };

    const complaints = await prisma.complaint.findMany({
      where,
      include: {
        resident: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, role: true } },
        updates: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ complaints, categories: CATEGORIES });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, async (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    const complaint = await prisma.complaint.create({
      data: {
        residentId: req.user.id,
        category: data.category,
        description: data.description,
        imageUrl: data.imageUrl,
      },
      include: { resident: { select: { name: true } } },
    });

    await prisma.complaintUpdate.create({
      data: { complaintId: complaint.id, userId: req.user.id, status: 'OPEN', note: 'Complaint raised' },
    });

    const admins = await prisma.user.findMany({ where: { role: 'ADMIN' } });
    for (const admin of admins) {
      await prisma.notification.create({
        data: {
          userId: admin.id,
          title: 'New Complaint',
          message: `${complaint.category}: ${data.description.slice(0, 80)}`,
          type: 'complaint',
        },
      });
      emitToUser(admin.id, 'complaint_updated', complaint);
    }

    emitToAll('complaint_updated', complaint);
    res.status(201).json({ complaint });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authenticate, async (req, res, next) => {
  try {
    const { status, assignedTo, note } = req.body;
    const complaint = await prisma.complaint.findUnique({ where: { id: req.params.id } });
    if (!complaint) return res.status(404).json({ error: 'Complaint not found' });

    const isAdmin = req.user.role === 'ADMIN';
    const isVendor = req.user.role === 'VENDOR' && complaint.assignedTo === req.user.id;
    const isOwner = complaint.residentId === req.user.id;

    if (!isAdmin && !isVendor && !(isOwner && status === 'CLOSED')) {
      return res.status(403).json({ error: 'Not allowed to update this complaint' });
    }

    const newStatus = status || (assignedTo && isAdmin ? 'ASSIGNED' : undefined);

    const updated = await prisma.complaint.update({
      where: { id: req.params.id },
      data: {
        ...(newStatus && { status: newStatus }),
        ...(assignedTo && isAdmin && { assignedTo }),
      },
      include: {
        resident: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
      },
    });

    if (newStatus) {
      await prisma.complaintUpdate.create({
        data: {
          complaintId: updated.id,
          userId: req.user.id,
          status: newStatus,
          note: note || (assignedTo ? 'Assigned to vendor' : `Status changed to ${newStatus}`),
        },
      });
    }

    emitToUser(updated.residentId, 'complaint_updated', updated);
    if (updated.assignedTo) emitToUser(updated.assignedTo, 'complaint_updated', updated);

    res.json({ complaint: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/vendors', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const vendors = await prisma.user.findMany({
      where: { role: 'VENDOR' },
      select: { id: true, name: true, email: true },
    });
    res.json({ vendors });
  } catch (err) {
    next(err);
  }
});

export default router;
