import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EstatisticaController } from './estatisticas.controller';
import { Questionario } from 'src/core/entities/questionario/questionario.entity';
import { EstatisticaService } from './estatisticas.service';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { EventoComentarios } from 'src/core/entities/evento/evento-comentarios.entity';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { EventoParticipante } from 'src/core/entities/evento/evento-participante.entity';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { Gamificacao } from '../../core/entities/gamificacao/gamificacao.entity';
import { MissaoParticipante } from '../../core/entities/gamificacao/missao-participante.entity';
import { AtividadeReacoes } from 'src/core/entities/atividade/atividade-reacoes.entity';
import { AtividadeComentarios } from 'src/core/entities/atividade/atividade-comentarios.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Atividade,
      Gamificacao,
      MissaoParticipante,
      Questionario,
      Evento,
      EventoComentarios,
      Participante,
      EventoParticipante,
      AtividadeReacoes,
      AtividadeComentarios,
      Questionario,
      Evento,
      EventoComentarios,
    ]),
  ],
  controllers: [EstatisticaController],
  providers: [EstatisticaService],
  exports: [EstatisticaService],
})
export class EstatisticaModule {}
