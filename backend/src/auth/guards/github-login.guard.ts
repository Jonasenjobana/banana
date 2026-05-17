import { Injectable, ExecutionContext, Optional, Inject } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { AuthModuleOptions } from '@nestjs/passport';
import type { Request } from 'express';

/**
 * GitHub OAuth 登录守卫 -- 支持 ?prompt=select_account 参数，
 * 用于在 401 页面/登录页主动切换 GitHub 账号。
 */
@Injectable()
export class GithubLoginGuard extends AuthGuard('github') {
  constructor(@Optional() @Inject(AuthModuleOptions) options?: any) {
    super(options);
  }

  getAuthenticateOptions(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<Request>();
    const prompt = req.query.prompt as string | undefined;
    if (prompt) {
      return { prompt };
    }
    return {};
  }
}
