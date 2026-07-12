import { Module } from '@nestjs/common';
import { SalasService } from './salas.service';
import { SalasController } from './salas.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EnderecoEvento } from 'src/core/entities/endereco/endereco-evento.entity';
import { EnderecoEventoLugares } from 'src/core/entities/endereco/endereco-evento-lugares.entity';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { QrCodeSala } from 'src/core/entities/qrcode/qrcode_sala.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      EnderecoEvento,
      EnderecoEventoLugares,
      Atividade,
      QrCodeSala,
    ]),
  ],
  controllers: [SalasController],
  providers: [SalasService],
})
export class SalasModule {}
