import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tag } from './tag.entity';

@Injectable()
export class TagsService {
  constructor(
    @InjectRepository(Tag)
    private tagsRepository: Repository<Tag>,
  ) {}

  findAll() {
    return this.tagsRepository.find({ order: { name: 'ASC' } });
  }

  findOne(id: number) {
    return this.tagsRepository.findOne({
      where: { id },
      relations: ['articles'],
    });
  }

  async remove(id: number) {
    await this.tagsRepository.delete(id);
  }
}
