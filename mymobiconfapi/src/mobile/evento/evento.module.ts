import { Module } from '@nestjs/common';
import { EventoService } from './evento.service';
import { EventoController } from './evento.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Evento } from '../../core/entities/evento/evento.entity';
import { EventoComentarios } from '../../core/entities/evento/evento-comentarios.entity';
import { EventoAvisos } from '../../core/entities/evento/evento-avisos.entity';
import { EnderecoEvento } from '../../core/entities/endereco/endereco-evento.entity';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { Questionario } from '../../core/entities/questionario/questionario.entity';
import { MissaoParticipante } from '../../core/entities/gamificacao/missao-participante.entity';
import { QuestionarioPerguntas } from '../../core/entities/questionario/questionario-perguntas.entity';
import { EventoParticipante } from 'src/core/entities/evento/evento-participante.entity';
import { PatrocinadoresModule } from '../patrocinadores/patrocinadores.module';
import { EventoCodigo } from 'src/core/entities/evento/evento-codigo.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Evento,
      EventoParticipante,
      EventoComentarios,
      EnderecoEvento,
      EventoAvisos,
      Atividade,
      Questionario,
      QuestionarioPerguntas,
      MissaoParticipante,
      EventoCodigo,
    ]),
    PatrocinadoresModule
  ],
  controllers: [EventoController],
  providers: [EventoService],
  exports: [EventoService],
})
export class EventoModule { }
