import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AtividadeReacaoCategorias } from '../../core/entities/atividade/atividade-reacao-categorias.entity';
import { AtividadeReacoes } from '../../core/entities/atividade/atividade-reacoes.entity';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { ReacoesService } from './reacoes.service';
import { ReacoesController } from './reacoes.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Atividade,
      AtividadeReacoes,
      AtividadeReacaoCategorias,
    ]),
  ],
  controllers: [ReacoesController],
  providers: [ReacoesService],
})
export class ReacoesModule {}
