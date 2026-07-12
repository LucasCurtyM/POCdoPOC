import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EstatisticaController } from './estatistica.controller';
import { EstatisticaService } from './estatistica.service';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { EventoComentarios } from 'src/core/entities/evento/evento-comentarios.entity';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { Questionario } from 'src/core/entities/questionario/questionario.entity';
import { EventoParticipante } from 'src/core/entities/evento/evento-participante.entity';
import { Duvida } from 'src/core/entities/duvida/duvida.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { ParticipanteDados } from 'src/core/entities/participante/participante-dados.entity';
import { AtividadeParticipante } from 'src/core/entities/atividade/atividade-participante.entity';
import { QuestionarioRespostaParticipante } from 'src/core/entities/questionario/questionario-resposta-participante.entity';
import { QrCodeConfirmacaoPresenca } from 'src/core/entities/qrcode/qrcode_confirmacao_presenca';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Atividade,
      Questionario,
      Evento,
      EventoComentarios,
      Participante,
      EventoParticipante,
      Duvida,
      ParticipanteDados,
      AtividadeParticipante,
      QuestionarioRespostaParticipante,
      QrCodeConfirmacaoPresenca,
    ]),
  ],
  controllers: [EstatisticaController],
  providers: [EstatisticaService, CryptoService],
})
export class EstatisticaModule {}
