import { Injectable, Logger } from '@nestjs/common';
import { RelatorioCoreService } from './relatorio-core.service';
import { EstatisticaService } from '../../estatisticas/estatisticas.service';

@Injectable()
export class ComentariosEventoRelatorioService {
  private readonly logger = new Logger(ComentariosEventoRelatorioService.name);

  constructor(
    private readonly relatorioCore: RelatorioCoreService,
    private readonly estatisticasService: EstatisticaService
  ) {}

  async gerarPdfRelatorioComentarios(
    eventoId: string,
    clienteId: string
  ): Promise<Buffer> {
    this.logger.log(
      `Iniciando geração de relatório de comentários para evento: ${eventoId}`
    );

    try {
      const dados = await this.estatisticasService.getDadosComentariosEvento(
        eventoId,
        clienteId
      );

      return await this.relatorioCore.gerarRelatorioComentarios(dados);
    } catch (error) {
      this.logger.error(
        `Erro ao gerar relatório de comentários: ${error.message}`,
        error.stack
      );
      throw error;
    }
  }
}
