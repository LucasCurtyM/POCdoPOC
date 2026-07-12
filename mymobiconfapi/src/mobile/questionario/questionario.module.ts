import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuestionarioService } from './questionario.service';
import { QuestionarioController } from './questionario.controller';
import { Questionario } from 'src/core/entities/questionario/questionario.entity';
import { QuestionarioPerguntas } from 'src/core/entities/questionario/questionario-perguntas.entity';
import { QuestionarioPerguntaOpcoes } from 'src/core/entities/questionario/questionario-pergunta-opcoes.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Questionario,
      QuestionarioPerguntas,
      QuestionarioPerguntaOpcoes,
    ]),
  ],
  controllers: [QuestionarioController],
  providers: [QuestionarioService],
})
export class QuestionarioModule { }
