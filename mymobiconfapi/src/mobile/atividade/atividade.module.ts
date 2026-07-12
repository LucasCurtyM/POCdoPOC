import { Module } from '@nestjs/common';
import { AtividadeService } from './atividade.service';
import { AtividadeController } from './atividade.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { AtividadeComentarios } from 'src/core/entities/atividade/atividade-comentarios.entity';
import { AtividadeComentarioRelevancia } from 'src/core/entities/atividade/atividade-comentario-relevancia.entity';
import { AtividadeReacaoCategorias } from '../../core/entities/atividade/atividade-reacao-categorias.entity';
import { AtividadeReacoes } from '../../core/entities/atividade/atividade-reacoes.entity';
import { EventoAtivoService } from 'src/core/modules/evento/evento-ativo.service';
import { EventoAtivoGuard } from '../../core/guards/evento-ativo.guard';
import { Evento } from '../../core/entities/evento/evento.entity';
import { EventoModule } from '../evento/evento.module';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { QrCodeSala } from '../../core/entities/qrcode/qrcode_sala.entity';
import { Participante } from '../../core/entities/participante/participante.entity';
import { EnderecoEventoLugares } from 'src/core/entities/endereco/endereco-evento-lugares.entity';
import { Tag } from 'src/core/entities/tag/tag.entity';
import { AtividadeParticipante } from 'src/core/entities/atividade/atividade-participante.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Atividade,
      AtividadeParticipante,
      AtividadeReacoes,
      AtividadeReacaoCategorias,
      AtividadeComentarios,
      AtividadeComentarioRelevancia,
      EventoAtivoGuard,
      Evento,
      QrCodeSala,
      Participante,
      EnderecoEventoLugares,
      Tag,
    ]),
    EventoModule,
  ],
  controllers: [AtividadeController],
  providers: [AtividadeService, EventoAtivoService, CryptoService],
  exports: [EventoAtivoService],
})
export class AtividadeModule { }
