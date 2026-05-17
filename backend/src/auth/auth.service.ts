import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(
    private configService: ConfigService,
    private jwtService: JwtService,
  ) {}

  async validateGithubUser(profile: any) {
    const allowedUsers = this.configService.get('GITHUB_ALLOWED_USERS', '');
    const usernames = allowedUsers.split(',').map((s: string) => s.trim()).filter(Boolean);
    const username = profile.username;

    if (!usernames.includes(username)) {
      throw new UnauthorizedException('此 GitHub 账户无权限访问');
    }

    return {
      id: profile.id,
      username: profile.username,
      avatar: profile._json?.avatar_url,
    };
  }

  login(user: { id: string; username: string; avatar: string }) {
    const payload = { id: user.id, username: user.username, avatar: user.avatar };
    return { access_token: this.jwtService.sign(payload) };
  }
}
