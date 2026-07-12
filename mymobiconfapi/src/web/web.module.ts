import { Module } from '@nestjs/common';
import { AtividadeModule } from './atividade/atividade.module';
import { EventoModule } from './evento/evento.module';
import { AuthModule } from './auth/auth.module';
import { DuvidaModule } from './duvida/duvida.module';
import { EnderecoEventoModule } from './endereco/endereco-evento.module';
import { QuestionarioModule } from './questionario/questionario.module';
import { TagModule } from './tag/tag.module';
import { GamificacaoModule } from './gamificacao/gamificacao.module';
import { EstatisticaModule } from './estatisticas/estatisticas.module';
import { OrganizadoresModule } from './organizadores/organizadores.module';
import { SalasModule } from './salas/salas.module';
import { SorteioModule } from './sorteio/sorteio.module';
import { PatrocinadoresModule } from './patrocinadores/patrocinadores.module';
import { EstandesModule } from './estandes/estandes.module';
import { AvisosModule } from './avisos/avisos.module';
import { ComentariosModule } from './comentarios/comentarios.module';
import { RelatorioModule } from './relatorio/relatorio.module';
import { OperacionalModule } from './operacional/operacional.module';
import { ScheduleModule } from './extrator-atividades/processador-dados-extraidos/schedule.module';
import { ExtractModule } from './extrator-atividades/extrator-dados/extract.module';
import { BulkActivitiesModule } from './extrator-atividades/atividades-bulk/bulk-activities.module';
import { LandingPageModule } from './landing-page/landing-page.module';
import { SuporteModule } from './suporte/suporte.module';
import { ArtigoModule } from './artigo/artigo.module';
import { RouterModule } from '@nestjs/core';

@Module({
  imports: [
    AtividadeModule,
    AuthModule,
    EventoModule,
    DuvidaModule,
    EnderecoEventoModule,
    QuestionarioModule,
    TagModule,
    GamificacaoModule,
    EstatisticaModule,
    OrganizadoresModule,
    SalasModule,
    SorteioModule,
    PatrocinadoresModule,
    EstandesModule,
    AvisosModule,
    ComentariosModule,
    RelatorioModule,
    OperacionalModule,
    ScheduleModule,
    ExtractModule,
    BulkActivitiesModule,
    LandingPageModule,
    SuporteModule,
    ArtigoModule,
    RouterModule.register([
      {
        path: 'web',
        children: [
          AtividadeModule,
          AuthModule,
          EventoModule,
          DuvidaModule,
          EnderecoEventoModule,
          QuestionarioModule,
          TagModule,
          GamificacaoModule,
          EstatisticaModule,
          OrganizadoresModule,
          SalasModule,
          SorteioModule,
          PatrocinadoresModule,
          EstandesModule,
          AvisosModule,
          ComentariosModule,
          RelatorioModule,
          OperacionalModule,
          ScheduleModule,
          ExtractModule,
          BulkActivitiesModule,
          LandingPageModule,
          SuporteModule,
          ArtigoModule,
        ],
      },
    ]),
  ],
})
export class WebModule {}
