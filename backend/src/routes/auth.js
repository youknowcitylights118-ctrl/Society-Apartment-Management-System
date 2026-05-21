import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(6),
  flatId: z.string().uuid().optional(),
  role: z.enum(['RESIDENT', 'ADMIN', 'SECURITY', 'VENDOR']).optional(),
});

function signToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function userResponse(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    isApproved: user.isApproved,
    resident: user.resident
      ? { flatId: user.resident.flatId, flat: user.resident.flat }
      : null,
  };
}

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({
      where: { email },
      include: { resident: { include: { flat: true } } },
    });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    if (user.role === 'RESIDENT' && !user.isApproved) {
      return res.status(403).json({ error: 'Account pending admin approval' });
    }
    const token = signToken(user);
    res.json({ token, user: userResponse(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const exists = await prisma.user.findUnique({ where: { email: data.email } });
    if (exists) return res.status(400).json({ error: 'Email already registered' });

    const role = data.role || 'RESIDENT';
    const isApproved = role !== 'RESIDENT';

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        phone: data.phone,
        passwordHash: await bcrypt.hash(data.password, 10),
        role,
        isApproved,
        ...(data.flatId && role === 'RESIDENT'
          ? {
              resident: { create: { flatId: data.flatId } },
            }
          : {}),
      },
      include: { resident: { include: { flat: true } } },
    });

    const token = signToken(user);
    res.status(201).json({
      token,
      user: userResponse(user),
      message: role === 'RESIDENT' ? 'Registered. Await admin approval.' : 'Registered successfully',
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: { resident: { include: { flat: true } } },
    });
    res.json({ user: userResponse(user) });
  } catch (err) {
    next(err);
  }
});

router.patch('/profile', authenticate, async (req, res, next) => {
  try {
    const { name, phone } = req.body;
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { ...(name && { name }), ...(phone && { phone }) },
      include: { resident: { include: { flat: true } } },
    });
    res.json({ user: userResponse(user) });
  } catch (err) {
    next(err);
  }
});

router.get('/users', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      include: { resident: { include: { flat: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({
      users: users.map((u) => ({
        ...userResponse(u),
        createdAt: u.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id/approve', authenticate, authorize('ADMIN'), async (req, res, next) => {
  try {
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { isApproved: true },
      include: { resident: { include: { flat: true } } },
    });
    res.json({ user: userResponse(user) });
  } catch (err) {
    next(err);
  }
});

router.get('/flats/available', async (req, res, next) => {
  try {
    const flats = await prisma.flat.findMany({ orderBy: { unitNo: 'asc' } });
    res.json({ flats });
  } catch (err) {
    next(err);
  }
});

router.get('/flats', authenticate, async (req, res, next) => {
  try {
    const flats = await prisma.flat.findMany({ orderBy: { unitNo: 'asc' } });
    res.json({ flats });
  } catch (err) {
    next(err);
  }
});

export default router;
