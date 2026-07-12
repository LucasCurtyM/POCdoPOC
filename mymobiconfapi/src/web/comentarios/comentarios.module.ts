import { Module } from '@nestjs/common';
import { ComentariosService } from './comentarios.service';
import { ComentariosController } from './comentarios.controller';
import { EventoComentarios } from 'src/core/entities/evento/evento-comentarios.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Evento } from 'src/core/entities/evento/evento.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Evento, EventoComentarios])],
  controllers: [ComentariosController],
  providers: [ComentariosService],
  exports: [ComentariosService],
})
export class ComentariosModule {}
