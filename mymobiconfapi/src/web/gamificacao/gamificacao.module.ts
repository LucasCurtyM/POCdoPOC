import { Module } from '@nestjs/common';
import { GamificacaoService } from './gamificacao.service';
import { GamificacaoController } from './gamificacao.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Gamificacao } from '../../core/entities/gamificacao/gamificacao.entity';
import { MissaoParticipante } from '../../core/entities/gamificacao/missao-participante.entity';
import { Missao } from '../../core/entities/gamificacao/missao.entity';
import { MissaoCategoria } from '../../core/entities/gamificacao/missao-categoria.entity';
import { NumeroSorteio } from '../../core/entities/gamificacao/numero-sorteio.entity';
import { NumeroSorteado } from '../../core/entities/gamificacao/numero-sorteado.entity';
import { Evento } from '../../core/entities/evento/evento.entity';
import { Tag } from 'src/core/entities/tag/tag.entity';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { QrCodeConfirmacaoPresenca } from 'src/core/entities/qrcode/qrcode_confirmacao_presenca';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { EventoModule } from '../evento/evento.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Gamificacao,
      NumeroSorteio,
      NumeroSorteado,
      MissaoParticipante,
      MissaoCategoria,
      Missao,
      Evento,
      Tag,
      Participante,
      QrCodeConfirmacaoPresenca,
      Atividade,
    ]),
    EventoModule,
  ],
  controllers: [GamificacaoController],
  providers: [GamificacaoService, CryptoService],
  exports: [GamificacaoService],
})
export class GamificacaoModule {}
