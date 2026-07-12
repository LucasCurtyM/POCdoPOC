import { Module } from '@nestjs/common';
import { ComentariosService } from './comentarios.service';
import { ComentariosController } from './comentarios.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { AtividadeComentarios } from 'src/core/entities/atividade/atividade-comentarios.entity';
import { AtividadeComentarioRelevancia } from 'src/core/entities/atividade/atividade-comentario-relevancia.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { EventoComentarios } from 'src/core/entities/evento/evento-comentarios.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Atividade,
      AtividadeComentarios,
      AtividadeComentarioRelevancia,
      EventoComentarios,
      Evento,
    ]),
  ],
  controllers: [ComentariosController],
  providers: [ComentariosService, CryptoService],
})
export class ComentariosModule {}
