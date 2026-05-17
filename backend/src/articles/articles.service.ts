import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { Article } from './article.entity';
import { Tag } from '../tags/tag.entity';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';

@Injectable()
export class ArticlesService {
  constructor(
    @InjectRepository(Article)
    private articlesRepository: Repository<Article>,
    @InjectRepository(Tag)
    private tagsRepository: Repository<Tag>,
  ) {}

  async findAll(page = 1, limit = 10, draft?: boolean) {
    const where: FindOptionsWhere<Article> = {};
    if (draft !== undefined) where.isDraft = draft;

    const [items, total] = await this.articlesRepository.findAndCount({
      where,
      relations: ['tags'],
      order: { updatedAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { items, total, page, limit };
  }

  async findOne(id: number) {
    const article = await this.articlesRepository.findOne({
      where: { id },
      relations: ['tags'],
    });
    if (!article) throw new NotFoundException('文章不存在');
    return article;
  }

  async create(dto: CreateArticleDto) {
    const tags = await this.resolveTags(dto.tags);
    const article = this.articlesRepository.create({
      title: dto.title,
      content: dto.content,
      isDraft: dto.isDraft ?? false,
      tags,
    });
    return this.articlesRepository.save(article);
  }

  async update(id: number, dto: UpdateArticleDto) {
    const article = await this.findOne(id);
    if (dto.tags) {
      article.tags = await this.resolveTags(dto.tags);
    }
    Object.assign(article, dto);
    return this.articlesRepository.save(article);
  }

  async remove(id: number) {
    const article = await this.findOne(id);
    return this.articlesRepository.remove(article);
  }

  async incrementViews(id: number) {
    const article = await this.findOne(id);
    article.views += 1;
    return this.articlesRepository.save(article);
  }

  private async resolveTags(tagNames?: string[]): Promise<Tag[]> {
    if (!tagNames) return [];
    return Promise.all(
      tagNames.map(async (name) => {
        let tag = await this.tagsRepository.findOne({ where: { name } });
        if (!tag) {
          tag = this.tagsRepository.create({ name });
          tag = await this.tagsRepository.save(tag);
        }
        return tag;
      }),
    );
  }
}
