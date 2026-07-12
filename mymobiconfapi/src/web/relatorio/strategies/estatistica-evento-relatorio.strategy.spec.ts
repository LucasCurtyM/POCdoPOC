import { Test, TestingModule } from '@nestjs/testing';
import { EstatisticaEventoRelatorioStrategy } from './estatistica-evento-relatorio.strategy';
import { EstatisticasEventoDados } from '../interfaces/estatistica-evento-dados.interface';

describe('EstatisticaEventoRelatorioStrategy', () => {
  let strategy: EstatisticaEventoRelatorioStrategy;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [EstatisticaEventoRelatorioStrategy],
    }).compile();

    strategy = module.get<EstatisticaEventoRelatorioStrategy>(
      EstatisticaEventoRelatorioStrategy
    );
  });

  it('deve ser definido', () => {
    expect(strategy).toBeDefined();
  });

  describe('gerarRelatorio', () => {
    it('deve gerar um PDF buffer', async () => {
      const dados: EstatisticasEventoDados = {
        eventoId: 'e1',
        nomeEvento: 'Evento Teste',
        participantes: { total: { total: 100 }, participanteGamificacao: 10 },
        atividades: { total: 10, dadosAtividades: [] },
        patrocinadores: { total: 5 },
        noticias: { total: 2 },
        questionarios: { respostasTotais: 50 },
        comentarios: { total: 20 },
        gamificacoes: { total: 0, dadoGamificacao: [] },
        totalCheckins: 80,
        totalAtividadesAgenda: 60,
        totalPerguntas: 15,
        totalPerguntasLidas: 10,
        totalMissoes: 30,
        totalMissoesCumpridas: 25,
      };

      const result = await strategy.gerarRelatorio(dados);
      expect(result).toBeDefined();
      expect(Buffer.isBuffer(result)).toBe(true);
    });

    it('deve lidar com atividades ordenadas por dia', async () => {
      const dados: EstatisticasEventoDados = {
        eventoId: 'e1',
        nomeEvento: 'Evento Teste',
        participantes: { total: { total: 100 }, participanteGamificacao: 10 },
        atividades: {
          total: 2,
          dadosAtividades: [
            {
              atividade: {
                id: 'a1',
                nome: 'Atividade 1',
                dataInicio: new Date('2024-03-20T10:00:00'),
                dataFim: new Date('2024-03-20T11:00:00'),
              },
              totalCheckins: 10,
              reacoesPorCategoria: {},
              atividadeComentarios: [],
            },
            {
              atividade: {
                id: 'a2',
                nome: 'Atividade 2',
                dataInicio: new Date('2024-03-21T10:00:00'),
                dataFim: new Date('2024-03-21T11:00:00'),
              },
              totalCheckins: 5,
              reacoesPorCategoria: {},
              atividadeComentarios: [],
            },
          ],
        },
        patrocinadores: { total: 5 },
        noticias: { total: 2 },
        questionarios: { respostasTotais: 50 },
        comentarios: { total: 20 },
        gamificacoes: { total: 0, dadoGamificacao: [] },
      };

      const result = await strategy.gerarRelatorio(dados);
      expect(result).toBeDefined();
      expect(Buffer.isBuffer(result)).toBe(true);
    });
  });
});
