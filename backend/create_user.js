const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash('password123', 10);
  // check if user exists first
  const existing = await prisma.user.findUnique({ where: { email: 'demo@example.com' } });
  if (existing) {
    const updated = await prisma.user.update({
      where: { email: 'demo@example.com' },
      data: { password: hash }
    });
    console.log('User updated with new password:', updated);
    return;
  }
  
  const user = await prisma.user.create({
    data: { email: 'demo@example.com', password: hash, name: 'Demo User' }
  });
  console.log('Created:', user);
}

main().finally(() => prisma.$disconnect());
