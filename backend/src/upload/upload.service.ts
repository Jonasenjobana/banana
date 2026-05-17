import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'node:crypto';
import * as path from 'node:path';

@Injectable()
export class UploadService {
  constructor(private configService: ConfigService) {}

  async uploadImage(
    githubToken: string,
    buffer: Buffer,
    originalName: string,
  ): Promise<string> {
    const owner = this.configService.get<string>('GITHUB_REPO_OWNER')!;
    const repo = this.configService.get<string>('GITHUB_REPO_NAME')!;
    const branch = this.configService.get<string>('GITHUB_ASSETS_BRANCH')!;

    // 按日期组织目录：images/2026/05/17/uuid.ext
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const ext = path.extname(originalName) || '.jpg';
    const randomName = crypto.randomUUID() + ext;
    const filePath = `images/${year}/${month}/${day}/${randomName}`;

    // 通过 GitHub API 提交到 images 分支
    const response = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${githubToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: `Upload image via blog [${year}-${month}-${day}]`,
          content: buffer.toString('base64'),
          branch,
        }),
      },
    );

    if (!response.ok) {
      const errBody = await response.text();
      if (response.status === 401 || response.status === 403) {
        throw new UnauthorizedException('GitHub 凭证失效，请重新登录');
      }
      throw new Error(`GitHub API 错误 (${response.status}): ${errBody}`);
    }

    // 返回 jsDelivr CDN URL
    return `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${branch}/${filePath}`;
  }
}
