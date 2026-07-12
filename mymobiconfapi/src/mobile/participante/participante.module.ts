import { Module } from '@nestjs/common';
import { ParticipanteService } from './participante.service';
import { ParticipanteController } from './participante.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EnderecoEvento } from '../../core/entities/endereco/endereco-evento.entity';
import { AtividadeParticipante } from '../../core/entities/atividade/atividade-participante.entity';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { EventoParticipante } from '../../core/entities/evento/evento-participante.entity';
import { Evento } from '../../core/entities/evento/evento.entity';
import { Participante } from '../../core/entities/participante/participante.entity';
import { ParticipanteDados } from '../../core/entities/participante/participante-dados.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { ParticipanteAvatar } from 'src/core/entities/participante/participante-avatar.entity';
import { ParticipanteFCMToken } from 'src/core/entities/participante/participante-fcm-token.entity';
import { ParticipanteEscolaridadeCategorias } from 'src/core/entities/participante/participante-escolaridade-categorias.entity';
import { ParticipanteAreasProfissionaisCategorias } from 'src/core/entities/participante/participante-areas-profissionais-categorias.entity';
import { ParticipanteConexoes } from 'src/core/entities/participante/participante-conexoes.entity';
import { ParticipanteConexoesStatus } from 'src/core/entities/participante/participante-conexoes-status.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Participante,
      ParticipanteDados,
      EnderecoEvento,
      Evento,
      AtividadeParticipante,
      Atividade,
      EventoParticipante,
      ParticipanteAvatar,
      ParticipanteFCMToken,
      ParticipanteEscolaridadeCategorias,
      ParticipanteAreasProfissionaisCategorias,
      ParticipanteConexoes,
      ParticipanteConexoesStatus,
    ]),
  ],
  exports: [ParticipanteService],
  controllers: [ParticipanteController],
  providers: [ParticipanteService, CryptoService],
})
export class ParticipanteModule {}
