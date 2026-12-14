
import 'dotenv/config';

import {
  PrismaClient,
  AuthProviderType,
  UserStatus,
  DriverCategory,
  DriverEmploymentType,
  DriverOnboardingSource,
} from '@prisma/client';


async function seedDriverProfiles(prisma: PrismaClient) {
  const users = await prisma.user.findMany({
    where: {
      deletedAt: null,
      status: UserStatus.ACTIVE,
      userRoles: {
        some: {
          isActive: true,
          revokedAt: null,
          role: {
            code: 'DRIVER',
            isActive: true,
            deletedAt: null,
          },
        },
      },
    },
    select: {
      id: true,
      driverProfile: {
        select: { id: true },
      },
    },
  });

  let created = 0;
  let skipped = 0;

  for (const user of users) {
    if (user.driverProfile) {
      skipped++;
      continue;
    }

    const result = await prisma.$queryRaw<{ id: bigint }[]>`
  SELECT nextval('public.driver_employee_code_seq') AS id
`;

const employeeCode = `EMP${result[0].id.toString().padStart(6, '0')}`;

    await prisma.driverProfile.create({
      data: {
        userId: user.id,
        employeeCode,
        driverCategory: DriverCategory.SUBSCRIPTION_DRIVER,
        employmentType: DriverEmploymentType.INDEPENDENT_CONTRACTOR,
        onboardingSource: DriverOnboardingSource.SELF_REGISTERED,
      },
    });

    created++;
  }

  console.log(`Driver profiles created: ${created}`);
  console.log(`Already existing profiles skipped: ${skipped}`);
}

const prisma = new PrismaClient();

async function main() {
 

  // 2. Seed vehicle models
  await seedDriverProfiles(prisma);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
