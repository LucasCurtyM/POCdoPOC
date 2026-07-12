import { Injectable, Logger } from '@nestjs/common';
import { RelatorioCoreService } from './relatorio-core.service';
import { EstatisticaService } from '../../estatisticas/estatisticas.service';
import { IaService } from 'src/core/modules/ia/ia.service';

@Injectable()
export class QuestionarioRelatorioService {
  private readonly logger = new Logger(QuestionarioRelatorioService.name);

  constructor(
    private readonly relatorioCore: RelatorioCoreService,
    private readonly estatisticasService: EstatisticaService,
    private readonly iaService: IaService
  ) {}

  async gerarPdfRelatorioQuestionario(
    questionarioId: string,
    clienteId: string
  ): Promise<Buffer> {
    this.logger.log(`Iniciando geração de relatório para: ${questionarioId}`);
    const startTime = Date.now();

    try {
      const dados =
        await this.estatisticasService.obtemDadosIndividuaisQuestionario(
          questionarioId,
          clienteId
        );

      const endTime = Date.now();
      this.logger.log(
        `Relatório gerado em ${endTime - startTime}ms para: ${questionarioId}`
      );

      return await this.relatorioCore.gerarRelatorioQuestionario(dados);
    } catch (error) {
      this.logger.error(
        `Erro ao gerar relatório em ${Date.now() - startTime}ms: ${error.message}`,
        error.stack
      );
      throw error;
    }
  }
}
