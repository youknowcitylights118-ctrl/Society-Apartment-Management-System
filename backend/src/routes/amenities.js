import { Router } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

const bookSchema = z.object({
  amenityId: z.string().uuid(),
  date: z.string(),
  startTime: z.string(),
  endTime: z.string(),
});

const amenitySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional().nullable(),
  isPaid: z.boolean().default(false),
  pricePerHour: z.number().nonnegative().optional().nullable(),
  maxHours: z.number().int().positive().default(2),
  openTime: z.string().default('06:00'),
  closeTime: z.string().default('22:00'),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const amenities = await prisma.amenity.findMany({ orderBy: { name: 'asc' } });
    res.json({ amenities });
  } catch (err) {
    next(err);
  }
});

router.get('/bookings', authenticate, async (req, res, next) => {
  try {
    let where = {};
    if (req.user.role === 'RESIDENT') where = { userId: req.user.id };

    const bookings = await prisma.booking.findMany({
      where,
      include: { amenity: true, user: { select: { name: true } } },
      orderBy: { date: 'desc' },
    });
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

router.post('/bookings', authenticate, async (req, res, next) => {
  try {
    const data = bookSchema.parse(req.body);
    const amenity = await prisma.amenity.findUnique({ where: { id: data.amenityId } });
    if (!amenity) return res.status(404).json({ error: 'Amenity not found' });

    const bookingDate = new Date(`${data.date}T12:00:00`);
    const conflict = await prisma.booking.findFirst({
      where: {
        amenityId: data.amenityId,
        date: bookingDate,
        status: { not: 'CANCELLED' },
        startTime: { lt: data.endTime },
        endTime: { gt: data.startTime },
      },
    });

    if (conflict) {
      return res.status(409).json({ error: 'Time slot already booked' });
    }

    const recentCount = await prisma.booking.count({
      where: {
        userId: req.user.id,
        amenityId: data.amenityId,
        createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        status: { not: 'CANCELLED' },
      },
    });

    if (recentCount >= 3) {
      return res.status(400).json({ error: 'Weekly booking limit reached' });
    }

    const startH = parseInt(data.startTime.split(':')[0], 10);
    const endH = parseInt(data.endTime.split(':')[0], 10);
    const hours = endH - startH;
    if (hours > amenity.maxHours) {
      return res.status(400).json({ error: `Max ${amenity.maxHours} hours allowed` });
    }

    const amount = amenity.isPaid && amenity.pricePerHour
      ? Number(amenity.pricePerHour) * hours
      : null;

    const booking = await prisma.booking.create({
      data: {
        amenityId: data.amenityId,
        userId: req.user.id,
        date: bookingDate,
        startTime: data.startTime,
        endTime: data.endTime,
        amount,
        status: 'CONFIRMED',
      },
      include: { amenity: true },
    });

    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
});

router.patch('/bookings/:id/cancel', authenticate, async (req, res, next) => {
  try {
    const booking = await prisma.booking.findUnique({ where: { id: req.params.id } });
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Not allowed' });
    }

    const updated = await prisma.booking.update({
      where: { id: req.params.id },
      data: { status: 'CANCELLED' },
    });
    res.json({ booking: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const data = amenitySchema.parse(req.body);
    const amenity = await prisma.amenity.create({ data });
    res.status(201).json({ amenity });
  } catch (err) {
    next(err);
  }
});

export default router;
