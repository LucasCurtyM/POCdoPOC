import { Module } from '@nestjs/common';
import { AtividadeService } from './atividade.service';
import { AtividadeController } from './atividade.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { AtividadeCategorias } from '../../core/entities/atividade/atividade-categorias.entity';
import { Evento } from '../../core/entities/evento/evento.entity';
import { EnderecoEventoLugares } from '../../core/entities/endereco/endereco-evento-lugares.entity';
import { Tag } from '../../core/entities/tag/tag.entity';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { AtividadeReacaoCategorias } from '../../core/entities/atividade/atividade-reacao-categorias.entity';
import { AtividadeConfiguracoes } from 'src/core/entities/atividade/atividade-configuracoes';
import { EventoModule } from '../evento/evento.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Atividade,
      Evento,
      AtividadeCategorias,
      EnderecoEventoLugares,
      AtividadeReacaoCategorias,
      Tag,
      AtividadeConfiguracoes,
    ]),
    EventEmitterModule.forRoot(),
    EventoModule,
  ],
  controllers: [AtividadeController],
  providers: [AtividadeService],
  exports: [AtividadeService],
})
export class AtividadeModule { }
