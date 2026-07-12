import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EstandesController } from './estandes.controller';
import { EstandesService } from './estandes.service';
import { EventoEstandes } from 'src/core/entities/evento/evento-estandes.entity';
import { QrCodeEstandePresenca } from 'src/core/entities/qrcode/qrcode_estande_presenca.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([EventoEstandes, QrCodeEstandePresenca]),
  ],
  controllers: [EstandesController],
  providers: [EstandesService],
  exports: [EstandesService],
})
export class EstandesModule {}
