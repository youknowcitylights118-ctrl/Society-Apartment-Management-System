import { Router } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { emitToAll } from '../sockets/index.js';

const router = Router();

const createSchema = z.object({
  title: z.string().min(3),
  content: z.string().min(10),
  category: z.enum(['EMERGENCY', 'MAINTENANCE', 'EVENTS', 'GENERAL']).optional(),
  isPinned: z.boolean().optional(),
  attachmentUrl: z.string().optional(),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const notices = await prisma.notice.findMany({
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
    });
    res.json({ notices });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    const notice = await prisma.notice.create({ data });

    const users = await prisma.user.findMany({ where: { isApproved: true } });
    for (const u of users) {
      await prisma.notification.create({
        data: {
          userId: u.id,
          title: 'New Notice',
          message: data.title,
          type: 'notice',
        },
      });
    }

    emitToAll('new_notice', notice);
    res.status(201).json({ notice });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    await prisma.notice.delete({ where: { id: req.params.id } });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
