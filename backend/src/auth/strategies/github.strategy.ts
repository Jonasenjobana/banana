import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-github2';

@Injectable()
export class GithubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(configService: ConfigService) {
    super({
      clientID: configService.get<string>('GITHUB_CLIENT_ID')!,
      clientSecret: configService.get<string>('GITHUB_CLIENT_SECRET')!,
      callbackURL: configService.get<string>('GITHUB_CALLBACK_URL')!,
      scope: ['user:email', 'public_repo'],
    });
  }

  /**
   * 透传 prompt 参数（如 select_account）到 GitHub 授权 URL，
   * 使登录页/401 页可以主动触发账号切换。
   */
  authorizationParams(options: Record<string, unknown>) {
    if (options.prompt) {
      return { prompt: options.prompt };
    }
    return {};
  }

  validate(
    accessToken: string,
    _refreshToken: string,
    profile: Record<string, unknown>,
  ) {
    return { ...profile, accessToken };
  }
}
