import { Module } from '@nestjs/common';
import { GamificacaoService } from './gamificacao.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GamificacaoListener } from './gamificacao.listener';
import { Gamificacao } from '../../../core/entities/gamificacao/gamificacao.entity';
import { MissaoParticipante } from '../../../core/entities/gamificacao/missao-participante.entity';
import { Missao } from '../../../core/entities/gamificacao/missao.entity';
import { Evento } from '../../../core/entities/evento/evento.entity';
import { NumeroSorteio } from '../../../core/entities/gamificacao/numero-sorteio.entity';
import { ParticipanteAcoes } from '../../../core/entities/gamificacao/participante-acoes.entity';
import { ParticipanteAcoesCategoria } from '../../../core/entities/gamificacao/participante-acoes-categoria.entity';
import { MissaoCategoria } from '../../../core/entities/gamificacao/missao-categoria.entity';
import { BullModule } from '@nestjs/bull';
import { GamificacaoProcessor } from './gamificacao.processor';
import { Participante } from '../../../core/entities/participante/participante.entity';
@Module({
  imports: [
    BullModule.registerQueue({
      name: 'gamificacao',
    }),
    TypeOrmModule.forFeature([
      Gamificacao,
      MissaoParticipante,
      Missao,
      MissaoCategoria,
      Evento,
      NumeroSorteio,
      ParticipanteAcoes,
      ParticipanteAcoesCategoria,
      Participante,
    ]),
  ],
  providers: [GamificacaoService, GamificacaoListener, GamificacaoProcessor],
  exports: [GamificacaoService],
})
export class CoreGamificacaoModule {}
