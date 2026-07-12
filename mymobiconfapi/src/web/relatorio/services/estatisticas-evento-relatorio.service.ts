// estatisticas-evento-relatorio.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { RelatorioCoreService } from './relatorio-core.service';
import { EstatisticaService } from '../../estatisticas/estatisticas.service';

@Injectable()
export class EstatisticaEventoRelatorioService {
  private readonly logger = new Logger(EstatisticaEventoRelatorioService.name);

  constructor(
    private readonly relatorioCore: RelatorioCoreService,
    private readonly estatisticasService: EstatisticaService
  ) {}

  async gerarPdfRelatorioEstatisticaEvento(
    eventoId: string,
    clienteId: string
  ): Promise<Buffer> {
    this.logger.log(
      `Iniciando geração de relatório de estatísticas para evento: ${eventoId}`
    );
    const startTime = Date.now();

    try {
      // Use getEstatisticasGeraisEvento para obter dados completos
      const dadosGerais =
        await this.estatisticasService.getEstatisticasGeraisEvento(
          eventoId,
          clienteId
        );

      // Combine com getEstatisticasEvento para obter dados detalhados das atividades
      const dadosDetalhados =
        await this.estatisticasService.getEstatisticasEvento(
          eventoId,
          clienteId
        );

      // Combinar os dados
      const dadosCombinados = {
        ...dadosDetalhados,
        nomeEvento: dadosGerais.nomeEvento,
        totalCheckins: dadosGerais.totalCheckins,
        totalAtividadesAgenda: dadosGerais.totalAtividadesAgenda,
        totalPerguntas: dadosGerais.totalPerguntas,
        totalPerguntasLidas: dadosGerais.totalPerguntasLidas,
        totalMissoes: dadosGerais.totalMissoes,
        totalMissoesCumpridas: dadosGerais.totalMissoesCumpridas,
      };

      // Enriquecer dados das atividades com estatísticas gerais
      if (
        dadosCombinados.atividades.dadosAtividades &&
        dadosGerais.atividadesDados
      ) {
        const atividadesEnriquecidas =
          dadosCombinados.atividades.dadosAtividades.map(
            (atividadeDetalhada) => {
              const atividadeGeral = dadosGerais.atividadesDados.find(
                (a) => a.id === atividadeDetalhada.atividade.id
              );
              return {
                ...atividadeDetalhada,
                totalCheckins: atividadeGeral?.totalCheckins,
                totalParticipacoes: atividadeGeral?.totalParticipacoes,
                totalPerguntas: atividadeGeral?.totalPerguntas,
                totalPerguntasLidas: atividadeGeral?.totalPerguntasLidas,
              };
            }
          );
        dadosCombinados.atividades.dadosAtividades = atividadesEnriquecidas;
      }

      const endTime = Date.now();
      this.logger.log(
        `Relatório de estatísticas gerado em ${endTime - startTime}ms para evento: ${eventoId}`
      );

      return await this.relatorioCore.gerarRelatorioEstatisticaEvento(
        dadosCombinados
      );
    } catch (error) {
      this.logger.error(
        `Erro ao gerar relatório de estatísticas em ${Date.now() - startTime}ms: ${error.message}`,
        error.stack
      );
      throw error;
    }
  }
}
