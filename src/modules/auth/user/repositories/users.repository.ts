import { PrismaService } from "@/infrastructure/database/prisma.service";
import { Injectable } from "@nestjs/common";

@Injectable()
export class UserRepository {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async findActiveUserRole(
    userId: string,
    roleId: string,
    roleName: string,
  ) {
    return this.prisma.userRole.findFirst({
      where: {
        userId,
        roleId,
        isActive: true,
        revokedAt: null,
        role: {
          code: roleName,
        },
        user: {
          deletedAt: null,
          status: 'ACTIVE',
        },
      },
      include: {
        user: true,
        role: true,
      },
    });
  }
}