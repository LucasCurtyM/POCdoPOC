import { Module } from '@nestjs/common';
import { ConexoesService } from './conexoes.service';
import { ConexoesController } from './conexoes.controller';
import { ParticipanteModule } from '../participante/participante.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { ParticipanteConexoesStatus } from 'src/core/entities/participante/participante-conexoes-status.entity';
import { ParticipanteConexoes } from 'src/core/entities/participante/participante-conexoes.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Participante,
      ParticipanteConexoes,
      ParticipanteConexoesStatus
    ]),
    ParticipanteModule
  ],
  controllers: [ConexoesController],
  providers: [ConexoesService, CryptoService],
})
export class ConexoesModule { }
