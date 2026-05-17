import {
  Controller,
  Get,
  Post,
  Body,
  Req,
  Res,
  UseGuards,
  HttpException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { GithubAuthGuard } from './guards/github-auth.guard';
import { GithubLoginGuard } from './guards/github-login.guard';
import type { Request, Response } from 'express';

interface AuthenticatedRequest extends Request {
  user: { id: string; username: string; avatar: string; accessToken?: string };
}

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private configService: ConfigService,
    private jwtService: JwtService,
  ) {}

  @Get('github')
  @UseGuards(GithubLoginGuard)
  githubLogin() {
    // GithubLoginGuard handles redirect to GitHub
  }

  @Get('github/callback')
  @UseGuards(GithubAuthGuard)
  githubCallback(@Req() req: AuthenticatedRequest, @Res() res: Response) {
    const frontendUrl = this.configService.get<string>(
      'FRONTEND_URL',
      'http://localhost:5173',
    );
    try {
      const user = this.authService.validateGithubUser(req.user);
      const { access_token } = this.authService.login(user);
      // 将 GitHub access token 存入 httpOnly cookie，用于后续上传图片
      res.cookie('github_token', req.user.accessToken, {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      res.redirect(`${frontendUrl}/auth/callback?token=${access_token}`);
    } catch (e) {
      // 无权访问（GITHUB_ALLOWED_USERS 校验不通过）→ 跳转到 401 页面
      if (e instanceof UnauthorizedException) {
        return res.redirect(`${frontendUrl}/401`);
      }
      const message = e instanceof HttpException ? e.message : '登录失败';
      res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(message)}`);
    }
  }

  @Post('session')
  createSession(
    @Body('token') token: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    try {
      this.jwtService.verify(token);
    } catch {
      throw new UnauthorizedException('无效的 token');
    }
    res.cookie('blog_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    return { ok: true };
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('blog_token');
    res.clearCookie('github_token');
    return { ok: true };
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  getProfile(@Req() req: AuthenticatedRequest) {
    return req.user;
  }
}
