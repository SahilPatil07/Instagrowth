import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '@/integrations/supabase/prisma.service';
import { encrypt, decrypt } from '@/common/utils/crypto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService
  ) {}

  /**
   * Exchanges Meta OAuth authorization code for long-lived access tokens,
   * discovers connected Instagram Business/Creator accounts, and saves them.
   */
  async handleMetaCallback(userId: string, code: string, redirectUri: string) {
    const appId = this.config.get<string>('META_APP_ID');
    const appSecret = this.config.get<string>('META_APP_SECRET');
    const jwtSecret = this.config.get<string>('SUPABASE_JWT_SECRET');

    if (!appId || !appSecret) {
      throw new BadRequestException('Meta App configurations are missing on server');
    }

    try {
      // 1. Exchange OAuth code for a short-lived access token
      const tokenUrl = `https://graph.facebook.com/v20.0/oauth/access_token?client_id=${appId}&redirect_uri=${encodeURIComponent(redirectUri)}&client_secret=${appSecret}&code=${code}`;
      const response = await fetch(tokenUrl);
      const data = await response.json() as any;

      if (data.error) {
        this.logger.error('Meta OAuth Token Exchange Error:', data.error);
        throw new BadRequestException(`Meta OAuth Failed: ${data.error.message}`);
      }

      const shortLivedToken = data.access_token;

      // 2. Exchange short-lived token for a long-lived user access token (~60 days)
      const longLivedUrl = `https://graph.facebook.com/v20.0/oauth/access_token?grant_type=fb_exchange_token&client_id=${appId}&client_secret=${appSecret}&fb_exchange_token=${shortLivedToken}`;
      const longLivedResponse = await fetch(longLivedUrl);
      const longLivedData = await longLivedResponse.json() as any;

      if (longLivedData.error) {
        this.logger.error('Meta Long-Lived Token Exchange Error:', longLivedData.error);
        throw new BadRequestException(`Meta Token Exchange Failed: ${longLivedData.error.message}`);
      }

      const userAccessToken = longLivedData.access_token;

      // 3. Get connected Facebook Pages
      const pagesUrl = `https://graph.facebook.com/v20.0/me/accounts?access_token=${userAccessToken}`;
      const pagesResponse = await fetch(pagesUrl);
      const pagesData = await pagesResponse.json() as any;

      if (pagesData.error) {
        throw new BadRequestException(`Failed to retrieve pages: ${pagesData.error.message}`);
      }

      const accountsConnected = [];

      // 4. For each page, query for connected Instagram Business accounts
      for (const page of pagesData.data || []) {
        const pageId = page.id;
        const pageAccessToken = page.access_token; // Page token can also be used

        // Retrieve connected Instagram accounts
        const igUrl = `https://graph.facebook.com/v20.0/${pageId}?fields=instagram_business_account&access_token=${pageAccessToken}`;
        const igResponse = await fetch(igUrl);
        const igData = await igResponse.json() as any;

        if (igData.instagram_business_account) {
          const igAccountId = igData.instagram_business_account.id;

          // Fetch Instagram account metadata (username)
          const profileUrl = `https://graph.facebook.com/v20.0/${igAccountId}?fields=username&access_token=${userAccessToken}`;
          const profileResponse = await fetch(profileUrl);
          const profileData = await profileResponse.json() as any;

          const username = profileData.username || 'unknown_instagram_user';

          // Encrypt access token before storing
          const encryptedToken = encrypt(userAccessToken, jwtSecret);

          // Update or create the account
          const account = await this.prisma.instagramAccount.upsert({
            where: { instagramId: igAccountId },
            update: {
              accessToken: encryptedToken,
              isConnected: true,
              username,
            },
            create: {
              userId,
              username,
              instagramId: igAccountId,
              facebookPageId: pageId,
              accessToken: encryptedToken,
            },
          });

          // Subscribe the app to the page webhooks (Meta requirement)
          await this.subscribeAppToPage(pageId, pageAccessToken);

          accountsConnected.push({
            id: account.id,
            username: account.username,
            instagramId: account.instagramId,
          });
        }
      }

      return {
        success: true,
        accounts: accountsConnected,
      };
    } catch (err) {
      this.logger.error('Meta Callback Exception:', err);
      throw new BadRequestException(err.message || 'Meta OAuth login flow failed');
    }
  }

  /**
   * Subscribes the app to receive webhooks from the connected Facebook Page.
   */
  private async subscribeAppToPage(pageId: string, pageAccessToken: string) {
    try {
      const subscribeUrl = `https://graph.facebook.com/v20.0/${pageId}/subscribed_apps?subscribed_fields=messages,messaging_postbacks,comments&access_token=${pageAccessToken}`;
      const response = await fetch(subscribeUrl, { method: 'POST' });
      const data = await response.json() as any;
      if (data.success) {
        this.logger.log(`Successfully subscribed app to Page: ${pageId}`);
      } else {
        this.logger.warn(`Subscription warning for Page ${pageId}: ${JSON.stringify(data)}`);
      }
    } catch (err) {
      this.logger.error(`Error subscribing app to page ${pageId}:`, err);
    }
  }

  /**
   * Retrieves and decrypts the access token for a connected Instagram account.
   */
  async decryptAccountToken(instagramAccountId: string): Promise<string> {
    const account = await this.prisma.instagramAccount.findUnique({
      where: { id: instagramAccountId },
    });

    if (!account) {
      throw new BadRequestException('Instagram account not found');
    }

    const jwtSecret = this.config.get<string>('SUPABASE_JWT_SECRET');
    return decrypt(account.accessToken, jwtSecret);
  }
}
