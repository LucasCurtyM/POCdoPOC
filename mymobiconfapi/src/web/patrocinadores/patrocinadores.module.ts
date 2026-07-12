import { Module } from '@nestjs/common';
import { PatrocinadoresService } from './patrocinadores.service';
import { PatrocinadoresController } from './patrocinadores.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventoPatrocinadoresImagem } from 'src/core/entities/evento/evento-patrocinadores-imagem.entity';
import { EventoPatrocinadores } from 'src/core/entities/evento/evento-patrocinadores.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { S3Service } from 'src/core/modules/aws_image/aws_image.service';
import { EventoModule } from '../evento/evento.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Evento,
      EventoPatrocinadores,
      EventoPatrocinadoresImagem,
    ]),
    EventoModule,
  ],
  controllers: [PatrocinadoresController],
  providers: [PatrocinadoresService, CryptoService, S3Service],
})
export class PatrocinadoresModule {}
