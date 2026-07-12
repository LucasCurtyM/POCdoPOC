import { Module } from '@nestjs/common';
import { EnderecoEventoService } from './endereco-evento.service';
import { EnderecoEventoController } from './endereco-evento.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EnderecoEvento } from '../../core/entities/endereco/endereco-evento.entity';
import { EnderecoEventoLugares } from '../../core/entities/endereco/endereco-evento-lugares.entity';
import { QrCodeSala } from '../../core/entities/qrcode/qrcode_sala.entity';
import { QrCodeModule } from '../../core/modules/qrcode/qrcode.module';
import { QrCodeService } from '../../core/modules/qrcode/qrcode.service';
@Module({
  imports: [
    TypeOrmModule.forFeature([
      EnderecoEvento,
      EnderecoEventoLugares,
      QrCodeSala,
    ]),
    QrCodeModule,
  ],
  controllers: [EnderecoEventoController],
  providers: [EnderecoEventoService, QrCodeService],
})
export class EnderecoEventoModule {}
