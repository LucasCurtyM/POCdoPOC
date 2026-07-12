import { Module } from '@nestjs/common';
import { GamificacaoService } from './gamificacao.service';
import { GamificacaoController } from './gamificacao.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MissaoParticipante } from '../../core/entities/gamificacao/missao-participante.entity';
import { Evento } from '../../core/entities/evento/evento.entity';
import { NumeroSorteio } from '../../core/entities/gamificacao/numero-sorteio.entity';
import { EventoAtivoService } from 'src/core/modules/evento/evento-ativo.service';
import { EventoModule } from '../evento/evento.module';
import { CoreGamificacaoModule } from '../../core/modules/gamificacao/gamificacao.module';
import { Participante } from '../../core/entities/participante/participante.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([MissaoParticipante, Evento, NumeroSorteio, Participante]),
    EventoModule,
    CoreGamificacaoModule,
  ],
  controllers: [GamificacaoController],
  providers: [GamificacaoService, EventoAtivoService],
  exports: [GamificacaoService, EventoAtivoService],
})
export class GamificacaoModule { }
