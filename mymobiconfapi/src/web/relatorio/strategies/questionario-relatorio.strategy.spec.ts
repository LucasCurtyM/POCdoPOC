import { Test, TestingModule } from '@nestjs/testing';
import { QuestionarioRelatorioStrategy } from './questionario-relatorio.strategy';
import { EstatisticaService } from '../../estatisticas/estatisticas.service';
import { IaService } from 'src/core/modules/ia/ia.service';
import { GraficoService } from '../services/grafico.service';
import { BadRequestException } from '@nestjs/common';

describe('QuestionarioRelatorioStrategy', () => {
  let strategy: QuestionarioRelatorioStrategy;
  let mockEstatisticasService: any;
  let mockIaService: any;
  let mockGraficoService: any;

  beforeEach(async () => {
    mockEstatisticasService = {};
    mockIaService = {
      resumirRespostasAbertas: jest.fn().mockResolvedValue('Resumo IA'),
    };
    mockGraficoService = {
      gerarGraficoPizza: jest.fn().mockResolvedValue({
        graficoBuffer: Buffer.from('grafico'),
        legendaItems: [],
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestionarioRelatorioStrategy,
        { provide: EstatisticaService, useValue: mockEstatisticasService },
        { provide: IaService, useValue: mockIaService },
        { provide: GraficoService, useValue: mockGraficoService },
      ],
    }).compile();

    strategy = module.get<QuestionarioRelatorioStrategy>(
      QuestionarioRelatorioStrategy
    );
  });

  it('deve ser definido', () => {
    expect(strategy).toBeDefined();
  });

  describe('gerarRelatorio', () => {
    it('deve lançar BadRequestException se não houver respostas', async () => {
      const dados = { numeroDeRespostas: 0 };
      await expect(strategy.gerarRelatorio(dados)).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve gerar um PDF buffer com respostas', async () => {
      const dados = {
        nome: 'Questionário Teste',
        numeroDeRespostas: 10,
        porcentagemPorPerguntaFechada: [
          { 'Pergunta 1': [{ 'Opção 1': '50%', 'Opção 2': '50%' }] },
        ],
        respostasPorPerguntaAberta: [{ 'Pergunta 2': ['Resposta 1'] }],
      };

      const result = await strategy.gerarRelatorio(dados);
      expect(result).toBeDefined();
      expect(Buffer.isBuffer(result)).toBe(true);
      expect(mockIaService.resumirRespostasAbertas).toHaveBeenCalled();
    });
  });
});
