import { Test, TestingModule } from '@nestjs/testing';
import { ComentariosEventoRelatorioStrategy } from './comentarios-evento-relatorio.strategy';
import { IaService } from 'src/core/modules/ia/ia.service';
import { ComentariosEventoDados } from '../interfaces/comentarios-evento-dados.interface';

describe('ComentariosEventoRelatorioStrategy', () => {
  let strategy: ComentariosEventoRelatorioStrategy;
  let mockIaService: any;

  beforeEach(async () => {
    mockIaService = {
      gerarResumoArtigoPadrao: jest.fn().mockResolvedValue('Resumo IA'),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ComentariosEventoRelatorioStrategy,
        { provide: IaService, useValue: mockIaService },
      ],
    }).compile();

    strategy = module.get<ComentariosEventoRelatorioStrategy>(
      ComentariosEventoRelatorioStrategy
    );
  });

  it('deve ser definido', () => {
    expect(strategy).toBeDefined();
  });

  describe('gerarRelatorio', () => {
    it('deve gerar um PDF buffer', async () => {
      const dados: ComentariosEventoDados = {
        nomeEvento: 'Evento Teste',
        totalComentarios: 1,
        totalParticipantes: 10,
        comentariosPorDia: [
          {
            dia: '2024-03-20',
            totalComentariosDia: 1,
            comentarios: [{ timestamp: '10:00', mensagem: 'Mensagem 1' }],
          },
        ],
      };

      const result = await strategy.gerarRelatorio(dados);
      expect(result).toBeDefined();
      expect(Buffer.isBuffer(result)).toBe(true);
      expect(mockIaService.gerarResumoArtigoPadrao).toHaveBeenCalled();
    });

    it('deve usar fallback se a IA falhar', async () => {
      mockIaService.gerarResumoArtigoPadrao.mockRejectedValue(new Error('IA Fail'));
      
      const dados: ComentariosEventoDados = {
        nomeEvento: 'Evento Teste',
        totalComentarios: 1,
        totalParticipantes: 10,
        comentariosPorDia: [
          {
            dia: '2024-03-20',
            totalComentariosDia: 1,
            comentarios: [{ timestamp: '10:00', mensagem: 'Mensagem 1' }],
          },
        ],
      };

      const result = await strategy.gerarRelatorio(dados);
      expect(result).toBeDefined();
      expect(Buffer.isBuffer(result)).toBe(true);
    });
  });
});
