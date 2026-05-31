import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@/integrations/supabase/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Syncs user details from Supabase session payload.
   * Ensures that the local user record matches their active email and name.
   */
  async syncUser(userId: string, email: string, name?: string, avatarUrl?: string) {
    return this.prisma.user.upsert({
      where: { id: userId },
      update: { email, name, avatarUrl },
      create: {
        id: userId,
        email,
        name: name || 'Instagram Creator',
        avatarUrl,
        subscriptionTier: 'STARTER',
      },
    });
  }

  /**
   * Fetches user profile with linked Instagram accounts and active subscriptions.
   */
  async getUserProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        accounts: {
          select: {
            id: true,
            username: true,
            instagramId: true,
            isConnected: true,
            createdAt: true,
          },
        },
        subscriptions: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User profile not found');
    }

    return user;
  }

  /**
   * Updates user details.
   */
  async updateProfile(userId: string, data: { name?: string; avatarUrl?: string }) {
    return this.prisma.user.update({
      where: { id: userId },
      data,
    });
  }
}
