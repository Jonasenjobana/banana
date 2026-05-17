import { Injectable, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import type { Response } from 'express';

/**
 * GitHub OAuth 回调专用守卫 — 失败时重定向到前端登录页而非返回 JSON
 */
@Injectable()
export class GithubAuthGuard extends AuthGuard('github') {
  constructor(private configService: ConfigService) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const result = (await super.canActivate(context)) as boolean;
      return result;
    } catch (err) {
      const res = context.switchToHttp().getResponse<Response>();
      const frontendUrl = this.configService.get<string>(
        'FRONTEND_URL',
        'http://localhost:5173',
      );

      const message = err instanceof Error ? err.message : 'GitHub 登录失败';
      console.error('[GithubAuthGuard] 认证失败:', message);

      res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(message)}`);
      return false;
    }
  }
}
