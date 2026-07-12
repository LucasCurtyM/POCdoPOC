import { Module } from '@nestjs/common';
import { EventoService } from './evento.service';
import { EventoController } from './evento.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Evento } from '../../core/entities/evento/evento.entity';
import { EnderecoEvento } from '../../core/entities/endereco/endereco-evento.entity';
import { EventoImagens } from 'src/core/entities/evento/evento-imagens.entity';
import { NotificationsModule } from '../../core/modules/notifications/notifications.module';
import { S3Service } from 'src/core/modules/aws_image/aws_image.service';
import { EventoConfiguracoes } from 'src/core/entities/evento/evento-configuracoes.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { EventoCacheService } from './evento-cache.service';
import { EventoCacheVersion } from '../../core/entities/evento/evento-cache-version.entity';
import { EventoCodigo } from 'src/core/entities/evento/evento-codigo.entity';


@Module({
  imports: [
    TypeOrmModule.forFeature([
      Evento,
      EnderecoEvento,
      EventoImagens,
      EventoConfiguracoes,
      EventoCacheVersion,
      EventoCodigo,
    ]),
    NotificationsModule,
  ],
  controllers: [EventoController],
  providers: [EventoService, S3Service, CryptoService, EventoCacheService],
  exports: [EventoService, EventoCacheService],
})
export class EventoModule { }
