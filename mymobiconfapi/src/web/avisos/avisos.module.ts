import { Module } from '@nestjs/common';
import { AvisosService } from './avisos.service';
import { AvisosController } from './avisos.controller';
import { FirebaseService } from 'src/core/modules/notifications/firebase.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventoAvisos } from 'src/core/entities/evento/evento-avisos.entity';
import { EventoParticipante } from 'src/core/entities/evento/evento-participante.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';

@Module({
  imports: [
      TypeOrmModule.forFeature([
        Evento,
        EventoAvisos,
        EventoParticipante,
      ]),
    ],
  controllers: [AvisosController],
  providers: [AvisosService, FirebaseService],
})
export class AvisosModule {}
