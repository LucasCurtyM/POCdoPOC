import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuestionarioService } from './questionario.service';
import { QuestionarioController } from './questionario.controller';
import { Questionario } from 'src/core/entities/questionario/questionario.entity';
import { QuestionarioPerguntas } from 'src/core/entities/questionario/questionario-perguntas.entity';
import { QuestionarioPerguntaOpcoes } from 'src/core/entities/questionario/questionario-pergunta-opcoes.entity';
import { QuestionarioRespostaParticipante } from 'src/core/entities/questionario/questionario-resposta-participante.entity';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { EventoModule } from '../evento/evento.module';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { Tag } from 'src/core/entities/tag/tag.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Questionario,
      QuestionarioPerguntas,
      QuestionarioPerguntaOpcoes,
      QuestionarioRespostaParticipante,
      Atividade,
      Evento,
      Participante,
      Tag,
    ]),
    EventoModule,
  ],
  controllers: [QuestionarioController],
  providers: [QuestionarioService, CryptoService],
})
export class QuestionarioModule {}
