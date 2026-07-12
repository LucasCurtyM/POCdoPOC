import { Module } from '@nestjs/common';
import { DuvidaService } from './duvida.service';
import { DuvidaController } from './duvida.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Duvida } from '../../core/entities/duvida/duvida.entity';
import { DuvidaRelevancia } from '../../core/entities/duvida/duvida_relevancia.entity';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { EventoAtivoService } from 'src/core/modules/evento/evento-ativo.service';
import { EventoAtivoGuard } from '../../core/guards/evento-ativo.guard';
import { Evento } from '../../core/entities/evento/evento.entity';
import { EventoModule } from '../evento/evento.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Duvida, DuvidaRelevancia, Atividade, Evento]),
    EventoModule,
  ],
  controllers: [DuvidaController],
  providers: [DuvidaService, EventoAtivoService],
  exports: [EventoAtivoService],
})
export class DuvidaModule {}
