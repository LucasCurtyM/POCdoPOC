import { Module } from '@nestjs/common';
import { RelatorioService } from './relatorio.service';
import { RelatorioCoreService } from './services/relatorio-core.service';
import { RelatorioFactoryService } from './services/relatorio-factory.service';
import { QuestionarioRelatorioService } from './services/questionario-relatorio.service';
import { QuestionarioRelatorioStrategy } from './strategies/questionario-relatorio.strategy';
import { GraficoService } from './services/grafico.service';
import { IaService } from 'src/core/modules/ia/ia.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RelatorioController } from './relatorio.controller';
import { EstatisticaEventoRelatorioService } from './services/estatisticas-evento-relatorio.service';
import { EstatisticaEventoRelatorioStrategy } from './strategies/estatistica-evento-relatorio.strategy';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { QuestionarioPerguntas } from 'src/core/entities/questionario/questionario-perguntas.entity';
import { QuestionarioRespostaParticipante } from 'src/core/entities/questionario/questionario-resposta-participante.entity';
import { Questionario } from 'src/core/entities/questionario/questionario.entity';
import { QrCodeConfirmacaoPresenca } from 'src/core/entities/qrcode/qrcode_confirmacao_presenca';
import { QrCodeEstandePresenca } from 'src/core/entities/qrcode/qrcode_estande_presenca.entity';
import { EventoEstandes } from 'src/core/entities/evento/evento-estandes.entity';
import { EstandesRankingRelatorioStrategy } from './strategies/estandes-ranking-relatorio.strategy';
import { EventoParticipante } from 'src/core/entities/evento/evento-participante.entity';
import { ParticipanteDados } from 'src/core/entities/participante/participante-dados.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { ComentariosEventoRelatorioService } from './services/comentarios-evento-relatorio.service';
import { ComentariosEventoRelatorioStrategy } from './strategies/comentarios-evento-relatorio.strategy';
import { EstatisticaModule } from '../estatisticas/estatisticas.module';
import { ComentariosModule } from '../comentarios/comentarios.module';

@Module({
  providers: [
    RelatorioService,
    RelatorioCoreService,
    RelatorioFactoryService,
    QuestionarioRelatorioService,
    EstatisticaEventoRelatorioService,
    QuestionarioRelatorioStrategy,
    EstatisticaEventoRelatorioStrategy,
    ComentariosEventoRelatorioService,
    ComentariosEventoRelatorioStrategy,
    EstandesRankingRelatorioStrategy,
    IaService,
    GraficoService,
    CryptoService,
  ],
  imports: [
    TypeOrmModule.forFeature([
      Questionario,
      QuestionarioRespostaParticipante,
      QuestionarioPerguntas,
      Evento,
      Atividade,
      QrCodeConfirmacaoPresenca,
      QrCodeEstandePresenca,
      EventoEstandes,
      EventoParticipante,
      ParticipanteDados,
    ]),
    EstatisticaModule,
    ComentariosModule,
  ],
  exports: [
    RelatorioService,
    RelatorioCoreService,
    QuestionarioRelatorioService,
  ],
  controllers: [RelatorioController],
})
export class RelatorioModule {}
