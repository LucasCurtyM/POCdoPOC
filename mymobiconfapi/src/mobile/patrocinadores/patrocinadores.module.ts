import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventoPatrocinadores } from '../../core/entities/evento/evento-patrocinadores.entity';
import { PatrocinadoresService } from './patrocinadores.service';
import { PatrocinadoresController } from './patrocinadores.controller';

@Module({
  imports: [TypeOrmModule.forFeature([EventoPatrocinadores])],
  controllers: [PatrocinadoresController],
  providers: [PatrocinadoresService],
  exports: [PatrocinadoresService],
})
export class PatrocinadoresModule {}
