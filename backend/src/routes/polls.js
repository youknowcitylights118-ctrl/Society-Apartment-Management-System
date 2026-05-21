import { Router } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { emitToAll } from '../sockets/index.js';

const router = Router();

const createSchema = z.object({
  title: z.string().min(3),
  description: z.string().optional(),
  isAnonymous: z.boolean().optional(),
  deadline: z.string(),
  options: z.array(z.string().min(1)).min(2),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const polls = await prisma.poll.findMany({
      include: {
        options: {
          include: { _count: { select: { votes: true } } },
        },
        votes: req.user.role === 'ADMIN' ? { include: { user: { select: { name: true } } } } : false,
      },
      orderBy: { createdAt: 'desc' },
    });

    const userVotes = await prisma.pollVote.findMany({
      where: { userId: req.user.id },
      select: { pollId: true, optionId: true },
    });

    res.json({
      polls: polls.map((p) => ({
        ...p,
        options: p.options.map((o) => ({
          id: o.id,
          text: o.text,
          voteCount: o._count.votes,
        })),
        userVoted: userVotes.find((v) => v.pollId === p.id)?.optionId || null,
        isActive: new Date(p.deadline) > new Date(),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    const poll = await prisma.poll.create({
      data: {
        title: data.title,
        description: data.description,
        isAnonymous: data.isAnonymous ?? true,
        deadline: new Date(data.deadline),
        options: { create: data.options.map((text) => ({ text })) },
      },
      include: { options: true },
    });

    emitToAll('poll_created', poll);
    res.status(201).json({ poll });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/vote', authenticate, async (req, res, next) => {
  try {
    const { optionId } = req.body;
    const poll = await prisma.poll.findUnique({ where: { id: req.params.id } });
    if (!poll) return res.status(404).json({ error: 'Poll not found' });
    if (new Date(poll.deadline) < new Date()) {
      return res.status(400).json({ error: 'Poll has ended' });
    }

    const vote = await prisma.pollVote.upsert({
      where: { pollId_userId: { pollId: req.params.id, userId: req.user.id } },
      create: { pollId: req.params.id, optionId, userId: req.user.id },
      update: { optionId },
    });

    res.json({ vote });
  } catch (err) {
    next(err);
  }
});

export default router;
