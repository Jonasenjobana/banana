import { Controller, Get, Post, Body, Req, Res, UseGuards, HttpException, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import type { Request, Response } from 'express';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private configService: ConfigService,
    private jwtService: JwtService,
  ) {}

  @Get('github')
  @UseGuards(AuthGuard('github'))
  githubLogin() {
    // Passport handles redirect to GitHub
  }

  @Get('github/callback')
  @UseGuards(AuthGuard('github'))
  async githubCallback(@Req() req: any, @Res() res: Response) {
    const frontendUrl = this.configService.get('FRONTEND_URL') || 'http://localhost:5173';
    try {
      const user = await this.authService.validateGithubUser(req.user);
      const { access_token } = this.authService.login(user);
      res.redirect(`${frontendUrl}/auth/callback?token=${access_token}`);
    } catch (e) {
      const message = e instanceof HttpException ? e.message : '登录失败';
      res.redirect(`${frontendUrl}/login?error=${encodeURIComponent(message)}`);
    }
  }

  @Post('session')
  createSession(@Body('token') token: string, @Res({ passthrough: true }) res: Response) {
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
    return { ok: true };
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  getProfile(@Req() req: any) {
    return req.user;
  }
}
