import { Module } from '@nestjs/common';
import { SorteioService } from './sorteio.service';
import { SorteioController } from './sorteio.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Gamificacao } from 'src/core/entities/gamificacao/gamificacao.entity';
import { MissaoParticipante } from 'src/core/entities/gamificacao/missao-participante.entity';
import { NumeroSorteado } from 'src/core/entities/gamificacao/numero-sorteado.entity';
import { NumeroSorteio } from 'src/core/entities/gamificacao/numero-sorteio.entity';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Gamificacao,
      NumeroSorteio,
      NumeroSorteado,
      MissaoParticipante,
      Participante,
    ]),
  ],
  controllers: [SorteioController],
  providers: [SorteioService, CryptoService],
})
export class SorteioModule {}
