import { Injectable, Logger } from '@nestjs/common';
import {
  RelatorioFactoryService,
  TipoRelatorio,
} from './relatorio-factory.service';

@Injectable()
export class RelatorioCoreService {
  private readonly logger = new Logger(RelatorioCoreService.name);

  constructor(private readonly relatorioFactory: RelatorioFactoryService) {}

  async gerarRelatorio(tipo: TipoRelatorio, dados: any): Promise<Buffer> {
    try {
      const strategy = this.relatorioFactory.criarStrategy(tipo);
      return await strategy.gerarRelatorio(dados);
    } catch (error) {
      this.logger.error(
        `Erro ao gerar relatório do tipo ${tipo}: ${error.message}`
      );
      throw error;
    }
  }

  async gerarRelatorioQuestionario(dados: any): Promise<Buffer> {
    return this.gerarRelatorio(TipoRelatorio.QUESTIONARIO, dados);
  }

  async gerarRelatorioEstatisticaEvento(dados: any): Promise<Buffer> {
    return this.gerarRelatorio(TipoRelatorio.ESTATISTICA_EVENTO, dados);
  }

  async gerarRelatorioComentarios(dados: any): Promise<Buffer> {
    return this.gerarRelatorio(TipoRelatorio.COMENTARIOS, dados);
  }
}
