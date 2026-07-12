import { Module } from '@nestjs/common';
import { AtividadeModule } from './atividade/atividade.module';
import { AuthModule } from './auth/auth.module';
import { DuvidaModule } from './duvida/duvida.module';
import { EventoModule } from './evento/evento.module';
import { ParticipanteModule } from './participante/participante.module';
import { QuestionarioModule } from './questionario/questionario.module';
import { GamificacaoModule } from './gamificacao/gamificacao.module';
import { EstatisticaModule } from './estatisticas/estatistica.module';
import { ComentariosModule } from './comentarios/comentarios.module';
import { ReacoesModule } from './reacoes/reacoes.module';
import { ConexoesModule } from './conexoes/conexoes.module';
import { PatrocinadoresModule } from './patrocinadores/patrocinadores.module';
import { AvisosModule } from './avisos/avisos.module';
import { CheckinModule } from './checkin/checkin.module';
import { EstandesModule } from './estandes/estandes.module';
import { RouterModule } from '@nestjs/core';

@Module({
  imports: [
    AtividadeModule,
    AuthModule,
    DuvidaModule,
    EventoModule,
    ParticipanteModule,
    QuestionarioModule,
    GamificacaoModule,
    EstatisticaModule,
    ComentariosModule,
    ReacoesModule,
    ConexoesModule,
    AvisosModule,
    CheckinModule,
    EstandesModule,
    PatrocinadoresModule,
    RouterModule.register([
      {
        path: 'mobile',
        children: [
          AtividadeModule,
          AuthModule,
          DuvidaModule,
          EventoModule,
          ParticipanteModule,
          QuestionarioModule,
          GamificacaoModule,
          EstatisticaModule,
          ComentariosModule,
          ReacoesModule,
          ConexoesModule,
          AvisosModule,
          CheckinModule,
          EstandesModule,
          PatrocinadoresModule,
        ],
      },
    ]),
  ],
})
export class MobileModule {}
