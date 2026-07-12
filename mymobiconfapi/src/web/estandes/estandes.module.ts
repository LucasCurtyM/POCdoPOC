import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventoEstandes } from 'src/core/entities/evento/evento-estandes.entity';
import { EventoEstandesImagem } from 'src/core/entities/evento/evento-estandes-imagem.entity';
import { EventoEstandesDatas } from 'src/core/entities/evento/evento-estandes-datas.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { S3Service } from 'src/core/modules/aws_image/aws_image.service';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { EventoModule } from '../evento/evento.module';
import { EstandesController } from './estandes.controller';
import { EstandesService } from './estandes.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      EventoEstandes,
      EventoEstandesImagem,
      EventoEstandesDatas,
      Evento,
    ]),
    EventoModule,
  ],
  controllers: [EstandesController],
  providers: [EstandesService, CryptoService, S3Service],
})
export class EstandesModule {}
