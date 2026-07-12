import { Module } from '@nestjs/common';
import { TagController } from './tag.controller';
import { TagService } from './tag.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Evento } from '../../core/entities/evento/evento.entity';
import { Tag } from '../../core/entities/tag/tag.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Evento, Tag])],
  controllers: [TagController],
  providers: [TagService],
})
export class TagModule {}
