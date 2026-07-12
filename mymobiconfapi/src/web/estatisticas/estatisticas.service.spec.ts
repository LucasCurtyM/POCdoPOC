import { Test, TestingModule } from '@nestjs/testing';
import { EstatisticaService } from './estatisticas.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Questionario } from '../../core/entities/questionario/questionario.entity';
import { Evento } from '../../core/entities/evento/evento.entity';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { AtividadeComentarios } from '../../core/entities/atividade/atividade-comentarios.entity';
import { DataSource } from 'typeorm';
import { BadRequestException } from '@nestjs/common';
import { I18nContext, I18nService } from 'nestjs-i18n';

describe('EstatisticaService', () => {
  let service: EstatisticaService;
  let mockQuestionarioRepository: any;
  let mockEventoRepository: any;
  let mockAtividadeRepository: any;
  let mockAtividadeComentariosRepository: any;
  let mockDataSource: any;
  let mockI18nService: any;

  beforeEach(async () => {
    mockQuestionarioRepository = {
      manager: {
        query: jest.fn(),
      },
    };

    mockEventoRepository = {
      findOne: jest.fn(),
      findOneBy: jest.fn(),
    };

    mockAtividadeRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
    };

    mockAtividadeComentariosRepository = {
      createQueryBuilder: jest.fn(),
    };

    mockDataSource = {
      query: jest.fn(),
    };

    mockI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EstatisticaService,
        {
          provide: getRepositoryToken(Questionario),
          useValue: mockQuestionarioRepository,
        },
        {
          provide: getRepositoryToken(Evento),
          useValue: mockEventoRepository,
        },
        {
          provide: getRepositoryToken(Atividade),
          useValue: mockAtividadeRepository,
        },
        {
          provide: getRepositoryToken(AtividadeComentarios),
          useValue: mockAtividadeComentariosRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: I18nService,
          useValue: mockI18nService,
        },
      ],
    }).compile();

    service = module.get<EstatisticaService>(EstatisticaService);

    jest.spyOn(I18nContext, 'current').mockReturnValue({
      lang: 'pt',
    } as any);
  });

  describe('obtemDadosGeraisQuestionarios', () => {
    it('deve lançar exceção se evento não encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.obtemDadosGeraisQuestionarios('evento1', 'cliente1')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se cliente inválido', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'outro',
      });
      await expect(
        service.obtemDadosGeraisQuestionarios('evento1', 'cliente1')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar dados gerais', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente1',
      });
      mockQuestionarioRepository.manager.query.mockResolvedValue([
        { questionario_nome: 'Q1', numero_respostas: '10' },
        { questionario_nome: 'Q2', numero_respostas: '5' },
      ]);

      const result = await service.obtemDadosGeraisQuestionarios(
        'evento1',
        'cliente1'
      );
      expect(result.respostasTotais).toBe(15);
      expect(result.contagemIndividualQuestionarios).toHaveLength(2);
    });
  });

  describe('obtemDadosIndividuaisQuestionario', () => {
    it('deve lançar exceção se questionário não encontrado', async () => {
      mockDataSource.query.mockResolvedValueOnce([]); // Primeira query retorna vazio
      await expect(
        service.obtemDadosIndividuaisQuestionario('q1', 'cliente1')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se cliente não tem acesso', async () => {
      mockDataSource.query.mockResolvedValueOnce([
        {
          id: 'q1',
          nome: 'Q1',
          clienteId: 'outroCliente',
        },
      ]);

      await expect(
        service.obtemDadosIndividuaisQuestionario('q1', 'cliente1')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar dados individuais do questionário', async () => {
      mockDataSource.query
        // 1. Get questionario
        .mockResolvedValueOnce([
          { id: 'q1', nome: 'Q1', clienteId: 'cliente1' },
        ])
        // 2. Get total responses
        .mockResolvedValueOnce([{ total: '10' }])
        // 3. Get percentages (closed questions)
        .mockResolvedValueOnce([
          { pergunta: 'P1', opcoes: [{ Op1: '50', Op2: '50' }] },
        ])
        // 4. Get open answers
        .mockResolvedValueOnce([{ pergunta: 'P2', resposta: 'Resp1' }])
        // 5. Get closed answers details
        .mockResolvedValueOnce([{ pergunta: 'P1', opcao: 'Op1' }]);

      const result = await service.obtemDadosIndividuaisQuestionario(
        'q1',
        'cliente1'
      );

      expect(result.nome).toBe('Q1');
      expect(result.numeroDeRespostas).toBe(10);
      expect(result.porcentagemPorPerguntaFechada).toHaveLength(1);
    });
  });

  describe('contagemParticipantes', () => {
    it('deve retornar total de participantes', async () => {
      mockDataSource.query.mockResolvedValueOnce([{ total: '50' }]);
      const result = await service.contagemParticipantes('evento1');
      expect(result.total).toBe(50);
    });
  });

  describe('obtemDadosAtividadePorId', () => {
    it('deve lançar exceção se atividade não encontrada', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue(null);
      await expect(
        service.obtemDadosAtividadePorId('a1', 'c1')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se cliente não autorizado', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue({
        id: 'a1',
        evento: { clienteId: 'outroCliente' },
      });
      await expect(
        service.obtemDadosAtividadePorId('a1', 'c1')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar dados da atividade', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue({
        id: 'a1',
        evento: { clienteId: 'c1' },
      });
      mockDataSource.query.mockResolvedValue([{ nome: 'Like', total: '10' }]);

      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([{ id: 'comment1' }]),
      };
      mockAtividadeComentariosRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const result = await service.obtemDadosAtividadePorId('a1', 'c1');
      expect(result.atividade.id).toBe('a1');
      expect(result.reacoesPorCategoria['Like']).toBe(10);
      expect(result.atividadeComentarios).toHaveLength(1);
    });
  });

  describe('getDadosComentariosEvento', () => {
    it('deve retornar dados de comentários agrupados por dia', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'e1',
        nome: 'Evento Teste',
        clienteId: 'c1',
      });
      // contagemComentarios (mockDataSource.query)
      mockDataSource.query.mockResolvedValueOnce([{ count: '5' }]);
      // totalParticipantes (mockDataSource.query)
      mockDataSource.query.mockResolvedValueOnce([{ total: '100' }]);
      // comentariosRaw (mockDataSource.query)
      mockDataSource.query.mockResolvedValueOnce([
        { mensagem: 'Msg 1', createdAt: new Date('2024-03-20T10:00:00') },
        { mensagem: 'Msg 2', createdAt: new Date('2024-03-20T11:00:00') },
        { mensagem: 'Msg 3', createdAt: new Date('2024-03-21T10:00:00') },
      ]);

      const result = await service.getDadosComentariosEvento('e1', 'c1');

      expect(result.nomeEvento).toBe('Evento Teste');
      expect(result.totalComentarios).toBe(5);
      expect(result.totalParticipantes).toBe(100);
      expect(result.comentariosPorDia).toHaveLength(2); // 2 dias diferentes
    });
  });

  describe('getEstatisticasEvento', () => {
    it('deve lançar exceção se evento não encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(service.getEstatisticasEvento('e1', 'c1')).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve lançar exceção se cliente não autorizado', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'e1',
        clienteId: 'outroCliente',
      });
      await expect(service.getEstatisticasEvento('e1', 'c1')).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve retornar todas as estatisticas agregadas', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'e1',
        clienteId: 'c1',
      });

      // Mocking all internal calls:
      // 1. obtemDadosGeraisQuestionarios -> questionarioRepository.manager.query
      mockQuestionarioRepository.manager.query.mockResolvedValue([]);
      // 2. contagemParticipantes -> dataSource.query
      mockDataSource.query.mockResolvedValueOnce([{ total: '10' }]);
      // 3. contagemComentarios -> dataSource.query
      mockDataSource.query.mockResolvedValueOnce([{ count: '20' }]);
      // 4. contagemParticipantesGamificacao -> dataSource.query
      mockDataSource.query.mockResolvedValueOnce([{ total: '5' }]);
      // 5. contagemPatrocinadores -> dataSource.query
      mockDataSource.query.mockResolvedValueOnce([{ count: '3' }]);
      // 6. contagemAtividades -> dataSource.query
      mockDataSource.query.mockResolvedValueOnce([{ total: 8 }]);
      // 7. contagemNoticias -> dataSource.query
      mockDataSource.query.mockResolvedValueOnce([{ total: 2 }]);
      // 8. atividadesIds -> dataSource.query
      mockDataSource.query.mockResolvedValueOnce([{ id: 'a1' }]);
      // 9. questionariosIds -> dataSource.query
      mockDataSource.query.mockResolvedValueOnce([]);
      // 10. gamificacoesRaw -> dataSource.query
      mockDataSource.query.mockResolvedValueOnce([]);
      // 11. obtemDadosAtividadePorId -> dataSource.query reacoes (vazia)
      mockDataSource.query.mockResolvedValueOnce([]);

      // Mock atividadeRepository for obtemDadosAtividadePorId
      mockAtividadeRepository.findOne.mockResolvedValue({
        id: 'a1',
        evento: { clienteId: 'c1' },
      });

      mockAtividadeComentariosRepository.createQueryBuilder.mockReturnValue({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      });

      const result = await service.getEstatisticasEvento('e1', 'c1');

      expect(result.participantes.total).toEqual({ total: 10 });
      expect(result.comentarios.total).toBe(20);
      expect(result.atividades.total).toBe(8);
    });
  });

  describe('contagemNoticias', () => {
    it('deve retornar contagem', async () => {
      mockDataSource.query.mockResolvedValueOnce([{ total: 10 }]);
      expect(await service.contagemNoticias('e1')).toBe(10);
    });
  });

  describe('obtemDadosGamificacaoPorId', () => {
    it('deve retornar dados da gamificação', async () => {
      mockDataSource.query.mockResolvedValueOnce([
        {
          id: 'g1',
          ativo: true,
          numeroMissoes: 5,
          premio: 'Premio',
          tags: [],
          totalMissoesConcluidas: '2',
          totalMissoesAtribuidas: '10',
        },
      ]);

      const result = await service.obtemDadosGamificacaoPorId('g1');
      expect(result.id).toBe('g1');
      expect(result.totalMissoesConcluidas).toBe(2);
    });

    it('deve lançar exceção se não encontrado', async () => {
      mockDataSource.query.mockResolvedValueOnce([]);
      await expect(service.obtemDadosGamificacaoPorId('g1')).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('getEstatisticasGeraisEvento', () => {
    it('deve lançar exceção se evento não encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.getEstatisticasGeraisEvento('e1', 'c1')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se cliente não autorizado', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'e1',
        clienteId: 'outroCliente',
      });
      await expect(
        service.getEstatisticasGeraisEvento('e1', 'c1')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar estatísticas gerais do evento', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'e1',
        nome: 'Evento 1',
        clienteId: 'c1',
      });

      // Mocks for Promise.all in getEstatisticasGeraisEvento
      mockQuestionarioRepository.manager.query.mockResolvedValue([]); // obtemDadosGeraisQuestionarios
      mockDataSource.query.mockResolvedValueOnce([{ total: 100 }]); // contagemParticipantes
      mockDataSource.query.mockResolvedValueOnce([{ count: '20' }]); // contagemComentarios
      mockDataSource.query.mockResolvedValueOnce([{ total: 5 }]); // contagemParticipantesGamificacao
      mockDataSource.query.mockResolvedValueOnce([{ count: '2' }]); // contagemPatrocinadores
      mockDataSource.query.mockResolvedValueOnce([{ total: 3 }]); // contagemAtividades
      mockDataSource.query.mockResolvedValueOnce([{ total: 4 }]); // contagemNoticias
      mockDataSource.query.mockResolvedValueOnce([{ total: 15 }]); // totalMissoesCumpridas
      mockDataSource.query.mockResolvedValueOnce([{ total: 30 }]); // totalMissoes

      mockAtividadeRepository.find.mockResolvedValue([
        { id: 'a1', nome: 'A1', dataInicio: new Date() },
      ]);

      // Mocks for getEstatisticasGeraisAtividade (called for 1 activity)
      mockAtividadeRepository.findOne.mockResolvedValue({
        id: 'a1',
        deletedAt: null,
      });
      mockDataSource.query.mockResolvedValueOnce([{ total: 10 }]); // checkins
      mockDataSource.query.mockResolvedValueOnce([{ total: 50 }]); // participacoes
      mockDataSource.query.mockResolvedValueOnce([{ total: 5 }]); // perguntas
      mockDataSource.query.mockResolvedValueOnce([{ total: 2 }]); // perguntas lidas

      const result = await service.getEstatisticasGeraisEvento('e1', 'c1');

      expect(result.nomeEvento).toBe('Evento 1');
      expect(result.totalParticipantes).toEqual({ total: 100 });
      expect(result.atividadesDados).toHaveLength(1);
      expect(result.totalCheckins).toBe(10);
      expect(result.totalAtividadesAgenda).toBe(50);
    });
  });

  describe('getEstatisticasGeraisAtividade', () => {
    it('deve lançar exceção se atividade não encontrada', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue(null);
      await expect(
        service.getEstatisticasGeraisAtividade('a1')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar estatísticas gerais da atividade', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue({ id: 'a1' });

      mockDataSource.query.mockResolvedValueOnce([{ total: 10 }]); // checkins
      mockDataSource.query.mockResolvedValueOnce([{ total: 20 }]); // participacoes
      mockDataSource.query.mockResolvedValueOnce([{ total: 5 }]); // perguntas
      mockDataSource.query.mockResolvedValueOnce([{ total: 3 }]); // perguntas lidas

      const result = await service.getEstatisticasGeraisAtividade('a1');

      expect(result.totalCheckins).toBe(10);
      expect(result.totalParticipacoes).toBe(20);
      expect(result.totalPerguntas).toBe(5);
      expect(result.totalPerguntasLidas).toBe(3);
    });
  });

  describe('getEstatisticasPerguntas', () => {
    it('deve lançar exceção se evento não encontrado', async () => {
      mockEventoRepository.findOneBy.mockResolvedValue(null);
      await expect(
        service.getEstatisticasPerguntas('e1', 'c1')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se cliente não autorizado', async () => {
      mockEventoRepository.findOneBy.mockResolvedValue({
        id: 'e1',
        clienteId: 'outroCliente',
      });
      await expect(
        service.getEstatisticasPerguntas('e1', 'c1')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar estatísticas de perguntas', async () => {
      mockEventoRepository.findOneBy.mockResolvedValue({
        id: 'e1',
        clienteId: 'c1',
      });
      mockAtividadeRepository.find.mockResolvedValue([
        { id: 'a1', nome: 'A1', dataInicio: new Date() },
      ]);

      // Mocks for queries inside the loop over activities
      mockDataSource.query.mockResolvedValueOnce([{ total: 10 }]); // totalPerguntas
      mockDataSource.query.mockResolvedValueOnce([{ total: 5 }]); // totalPerguntasLidas
      mockDataSource.query.mockResolvedValueOnce([]); // perguntas array

      const result = await service.getEstatisticasPerguntas('e1', 'c1');

      expect(result.atividadesPerguntas).toHaveLength(1);
      expect(result.totalPerguntas).toBe(10);
      expect(result.totalPerguntasLidas).toBe(5);
    });
  });
});
