import { Module } from '@nestjs/common';
import { DuvidaService } from './duvida.service';
import { DuvidaController } from './duvida.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Duvida } from '../../core/entities/duvida/duvida.entity';
import { Evento } from '../../core/entities/evento/evento.entity';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { CryptoService } from '../../core/modules/crypto/crypto.service';

@Module({
  imports: [TypeOrmModule.forFeature([Duvida, Evento, Atividade])],
  controllers: [DuvidaController],
  providers: [DuvidaService,  CryptoService],
})
export class DuvidaModule {}
