import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CheckinService } from './checkin.service';
import { CheckinController } from './checkin.controller';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { QrCodeConfirmacaoPresenca } from 'src/core/entities/qrcode/qrcode_confirmacao_presenca';
import { QrCodeSala } from 'src/core/entities/qrcode/qrcode_sala.entity';
import { QrCodeEstandePresenca } from 'src/core/entities/qrcode/qrcode_estande_presenca.entity';
import { EventoEstandes } from 'src/core/entities/evento/evento-estandes.entity';
import { EventoParticipante } from 'src/core/entities/evento/evento-participante.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Atividade,
      QrCodeConfirmacaoPresenca,
      QrCodeSala,
      QrCodeEstandePresenca,
      EventoEstandes,
      EventoParticipante,
    ]),
  ],
  controllers: [CheckinController],
  providers: [CheckinService],
})
export class CheckinModule { }
