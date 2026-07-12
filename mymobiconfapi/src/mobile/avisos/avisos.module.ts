import { Module } from '@nestjs/common';
import { AvisosService } from './avisos.service';
import { AvisosController } from './avisos.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventoAvisos } from 'src/core/entities/evento/evento-avisos.entity';

@Module({
  imports: [
      TypeOrmModule.forFeature([
        EventoAvisos,
      ]),
    ],
  controllers: [AvisosController],
  providers: [AvisosService],
})
export class AvisosModule {}
