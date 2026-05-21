import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  await prisma.pollVote.deleteMany();
  await prisma.pollOption.deleteMany();
  await prisma.poll.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.complaintUpdate.deleteMany();
  await prisma.complaint.deleteMany();
  await prisma.visitor.deleteMany();
  await prisma.notice.deleteMany();
  await prisma.resident.deleteMany();
  await prisma.user.deleteMany();
  await prisma.amenity.deleteMany();
  await prisma.flat.deleteMany();

  const password = await bcrypt.hash('password123', 10);

  const flats = await Promise.all([
    prisma.flat.create({ data: { unitNo: 'A-101', block: 'A', floor: 1 } }),
    prisma.flat.create({ data: { unitNo: 'A-102', block: 'A', floor: 1 } }),
    prisma.flat.create({ data: { unitNo: 'B-201', block: 'B', floor: 2 } }),
    prisma.flat.create({ data: { unitNo: 'B-202', block: 'B', floor: 2 } }),
  ]);

  const admin = await prisma.user.create({
    data: {
      name: 'Society Admin',
      email: 'admin@societyhub.com',
      phone: '9876543210',
      passwordHash: password,
      role: 'ADMIN',
      isApproved: true,
    },
  });

  const security = await prisma.user.create({
    data: {
      name: 'Gate Security',
      email: 'security@societyhub.com',
      phone: '9876543211',
      passwordHash: password,
      role: 'SECURITY',
      isApproved: true,
    },
  });

  const vendor = await prisma.user.create({
    data: {
      name: 'Maintenance Vendor',
      email: 'vendor@societyhub.com',
      phone: '9876543212',
      passwordHash: password,
      role: 'VENDOR',
      isApproved: true,
    },
  });

  const resident = await prisma.user.create({
    data: {
      name: 'Rahul Sharma',
      email: 'resident@societyhub.com',
      phone: '9876543213',
      passwordHash: password,
      role: 'RESIDENT',
      isApproved: true,
      resident: { create: { flatId: flats[0].id } },
    },
  });

  const resident2 = await prisma.user.create({
    data: {
      name: 'Priya Patel',
      email: 'priya@societyhub.com',
      phone: '9876543214',
      passwordHash: password,
      role: 'RESIDENT',
      isApproved: true,
      resident: { create: { flatId: flats[1].id } },
    },
  });

  const amenities = await Promise.all([
    prisma.amenity.create({ data: { name: 'Clubhouse', description: 'Community hall', maxHours: 4 } }),
    prisma.amenity.create({ data: { name: 'Gym', description: 'Fitness center', maxHours: 2 } }),
    prisma.amenity.create({ data: { name: 'Swimming Pool', description: 'Pool access', maxHours: 2, isPaid: true, pricePerHour: 200 } }),
    prisma.amenity.create({ data: { name: 'Tennis Court', description: 'Outdoor court', maxHours: 2 } }),
    prisma.amenity.create({ data: { name: 'Party Hall', description: 'Event space', maxHours: 6, isPaid: true, pricePerHour: 500 } }),
  ]);

  const now = new Date();
  const dueDate = new Date(now.getFullYear(), now.getMonth(), 15);

  await prisma.invoice.createMany({
    data: [
      { flatId: flats[0].id, amount: 3500, month: 'May 2026', dueDate, status: 'PENDING' },
      { flatId: flats[1].id, amount: 3500, month: 'May 2026', dueDate, status: 'PENDING' },
      { flatId: flats[2].id, amount: 4200, month: 'May 2026', dueDate, status: 'OVERDUE', penalty: 200 },
    ],
  });

  await prisma.complaint.create({
    data: {
      residentId: resident.id,
      category: 'Plumbing',
      description: 'Water leakage in bathroom tap. Needs urgent repair.',
      status: 'OPEN',
    },
  });

  await prisma.complaint.create({
    data: {
      residentId: resident2.id,
      category: 'Electrical',
      description: 'Street light near B block not working.',
      status: 'ASSIGNED',
      assignedTo: vendor.id,
    },
  });

  await prisma.notice.createMany({
    data: [
      {
        title: 'Water Supply Maintenance',
        content: 'Water supply will be interrupted on Saturday 9 AM - 2 PM for pipeline maintenance.',
        category: 'MAINTENANCE',
        isPinned: true,
      },
      {
        title: 'Society Annual Meeting',
        content: 'Annual general meeting on 30th May at 6 PM in the clubhouse. All residents requested to attend.',
        category: 'EVENTS',
      },
      {
        title: 'Fire Safety Drill',
        content: 'Emergency fire drill scheduled for next Sunday at 10 AM.',
        category: 'EMERGENCY',
        isPinned: true,
      },
    ],
  });

  const poll = await prisma.poll.create({
    data: {
      title: 'Approve Gym Equipment Upgrade?',
      description: 'Budget of Rs. 2,00,000 for new gym equipment',
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      options: {
        create: [{ text: 'Yes, approve' }, { text: 'No, defer' }, { text: 'Need more details' }],
      },
    },
  });

  await prisma.booking.create({
    data: {
      amenityId: amenities[0].id,
      userId: resident.id,
      date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      startTime: '18:00',
      endTime: '20:00',
      status: 'CONFIRMED',
    },
  });

  await prisma.visitor.create({
    data: {
      flatId: flats[0].id,
      name: 'Amit Guest',
      phone: '9988776655',
      purpose: 'Personal visit',
      status: 'PENDING',
      qrCode: 'SH-DEMO001',
    },
  });

  console.log('Seed completed!');
  console.log('\nDemo accounts (password: password123):');
  console.log('  Admin:    admin@societyhub.com');
  console.log('  Resident: resident@societyhub.com');
  console.log('  Security: security@societyhub.com');
  console.log('  Vendor:   vendor@societyhub.com');
  console.log('  Resident: priya@societyhub.com');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
