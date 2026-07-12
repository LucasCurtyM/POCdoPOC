import { Injectable } from '@nestjs/common';
import { IRelatorioStrategy } from '../interfaces/relatorio-strategy.interface';
import { QuestionarioRelatorioStrategy } from '../strategies/questionario-relatorio.strategy';
import { EstatisticaEventoRelatorioStrategy } from '../strategies/estatistica-evento-relatorio.strategy';
import { ComentariosEventoRelatorioStrategy } from '../strategies/comentarios-evento-relatorio.strategy';
import { EstandesRankingRelatorioStrategy } from '../strategies/estandes-ranking-relatorio.strategy';

export enum TipoRelatorio {
  QUESTIONARIO = 'questionario',
  ESTATISTICA_EVENTO = 'estatistica_evento',
  ANALITICO = 'analitico',
  COMPARATIVO = 'comparativo',
  COMENTARIOS = 'comentarios',
  ESTANDES_RANKING = 'estandes_ranking',
}

@Injectable()
export class RelatorioFactoryService {
  constructor(
    private readonly questionarioStrategy: QuestionarioRelatorioStrategy,
    private readonly estatisticaEventoStrategy: EstatisticaEventoRelatorioStrategy,
    private readonly comentariosStrategy: ComentariosEventoRelatorioStrategy,
    private readonly estandesRankingStrategy: EstandesRankingRelatorioStrategy
  ) {}

  criarStrategy(tipo: TipoRelatorio): IRelatorioStrategy {
    switch (tipo) {
      case TipoRelatorio.QUESTIONARIO:
        return this.questionarioStrategy;
      case TipoRelatorio.ESTATISTICA_EVENTO:
        return this.estatisticaEventoStrategy;
      case TipoRelatorio.COMENTARIOS:
        return this.comentariosStrategy;
      case TipoRelatorio.ESTANDES_RANKING:
        return this.estandesRankingStrategy;
      case TipoRelatorio.ANALITICO:
        throw new Error('Strategy não implementada');
      case TipoRelatorio.COMPARATIVO:
        throw new Error('Strategy não implementada');
      default:
        throw new Error(`Tipo de relatório não suportado: ${tipo}`);
    }
  }
}
