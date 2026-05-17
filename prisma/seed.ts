import { PrismaClient, Role, AgeGroup, CourseCategory } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding OmniSkill Center...');

  // Badges
  const badges = [
    { name: 'first_lesson', description: 'Completed first lesson', icon: '🎯', xpRequired: 0 },
    { name: 'week_streak', description: '7-day streak', icon: '🔥', xpRequired: 100 },
    { name: 'xp_500', description: 'Earned 500 XP', icon: '⭐', xpRequired: 500 },
    { name: 'xp_1000', description: 'Earned 1000 XP', icon: '🏆', xpRequired: 1000 },
    { name: 'first_cert', description: 'First certificate', icon: '🎓', xpRequired: 0 },
    { name: 'quiz_ace', description: '100% on a quiz', icon: '🎲', xpRequired: 0 },
  ];
  for (const b of badges) {
    await prisma.badge.upsert({ where: { name: b.name }, update: {}, create: b });
  }

  // Admin
  const adminHash = await bcrypt.hash('Admin@12345', 12);
  await prisma.user.upsert({
    where: { email: 'admin@omniskillcenter.com' },
    update: {},
    create: {
      email: 'admin@omniskillcenter.com',
      passwordHash: adminHash,
      firstName: 'Admin',
      lastName: 'OmniSkill',
      role: Role.ADMIN,
      isVerified: true,
    },
  });

  // Teacher
  const teacherHash = await bcrypt.hash('Teacher@12345', 12);
  const teacher = await prisma.user.upsert({
    where: { email: 'sarah.kim@omniskillcenter.com' },
    update: {},
    create: {
      email: 'sarah.kim@omniskillcenter.com',
      passwordHash: teacherHash,
      firstName: 'Sarah',
      lastName: 'Kim',
      role: Role.TEACHER,
      isVerified: true,
      teacherProfile: {
        create: {
          bio: 'CELTA-certified English teacher with 8 years experience.',
          specializations: [CourseCategory.ENGLISH, CourseCategory.IELTS_PREP],
          languages: ['English', 'Korean'],
          hourlyRateUsd: 25.00,
          rating: 4.9,
          totalReviews: 48,
          totalStudents: 120,
          isVerified: true,
          availability: { Mon: ['09:00','10:00','11:00'], Wed: ['14:00','15:00'], Fri: ['09:00','10:00'] },
        },
      },
    },
  });

  // Student
  const studentHash = await bcrypt.hash('Student@12345', 12);
  await prisma.user.upsert({
    where: { email: 'alex.morgan@example.com' },
    update: {},
    create: {
      email: 'alex.morgan@example.com',
      passwordHash: studentHash,
      firstName: 'Alex',
      lastName: 'Morgan',
      role: Role.STUDENT,
      ageGroup: AgeGroup.ADULT,
      isVerified: true,
      studentProfile: { create: { englishLevel: 'B2', learningGoal: 'IELTS Band 7' } },
      gamification: { create: { xp: 1240, level: 5, streak: 14, lastActiveAt: new Date() } },
      subscription: { create: { plan: 'PRO' } },
    },
  });

  // Course
  const teacherProfile = await prisma.teacherProfile.findUnique({ where: { userId: teacher.id } });
  await prisma.course.upsert({
    where: { id: 'seed-course-b1-english' },
    update: {},
    create: {
      id: 'seed-course-b1-english',
      title: 'English B1 — Intermediate',
      description: 'Master B1 English: speaking, grammar, listening and writing.',
      category: CourseCategory.ENGLISH,
      ageGroup: AgeGroup.ADULT,
      level: 'B1',
      durationHours: 40,
      isPublished: true,
      isFeatured: true,
      teacherId: teacherProfile.id,
      modules: {
        create: [
          {
            title: 'Module 1: Speaking',
            position: 1,
            contents: {
              create: [
                { title: 'Intro to phonetics', type: 'VIDEO', position: 1, durationMin: 10, isPublished: true },
                { title: 'Pronunciation quiz', type: 'QUIZ', position: 2, isPublished: true },
              ],
            },
          },
          {
            title: 'Module 2: Grammar',
            position: 2,
            contents: {
              create: [
                { title: 'Past tenses', type: 'VIDEO', position: 1, durationMin: 20, isPublished: true },
                { title: 'Grammar exercise', type: 'EXERCISE', position: 2, isPublished: true },
              ],
            },
          },
        ],
      },
    },
  });

  console.log('✅ Seed complete');
  console.log('   admin@omniskillcenter.com     → Admin@12345');
  console.log('   sarah.kim@omniskillcenter.com → Teacher@12345');
  console.log('   alex.morgan@example.com       → Student@12345');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
