import { Test, TestingModule } from '@nestjs/testing';
import { QuestionarioService } from './questionario.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Questionario } from '../../core/entities/questionario/questionario.entity';
import { QuestionarioPerguntas } from '../../core/entities/questionario/questionario-perguntas.entity';
import { QuestionarioRespostaParticipante } from '../../core/entities/questionario/questionario-resposta-participante.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BadRequestException } from '@nestjs/common';
import { EnviarRespostaDto } from './dto/enviar-resposta-questionario.dto';
import { ParticipanteAcaoCategoriaEnum } from '../../core/enum/participante-acao-categoria.enum';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

describe('QuestionarioService', () => {
  let service: QuestionarioService;
  let mockQuestionarioRepository: any;
  let mockPerguntasRepository: any;
  let mockRespostaRepository: any;
  let mockTransactionManager: any;
  let eventEmitter: { emit: jest.Mock };
  let mockAppI18nService: any;

  beforeEach(async () => {
    // Mocks para Repositories
    mockQuestionarioRepository = {
      findOne: jest.fn(),
      createQueryBuilder: jest.fn(),
      manager: {},
    };

    mockPerguntasRepository = {
      findBy: jest.fn(),
      count: jest.fn(),
      createQueryBuilder: jest.fn(() => ({
        select: jest.fn().mockReturnThis(),
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getQuery: jest.fn().mockReturnValue('SUBQUERY'),
      })),
    };

    mockRespostaRepository = {
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      count: jest.fn(),
    };

    // Mock do Transaction Manager
    mockTransactionManager = {
      getRepository: jest.fn().mockImplementation((entity) => {
        if (entity === Questionario) return mockQuestionarioRepository;
        if (entity === QuestionarioPerguntas) return mockPerguntasRepository;
        if (entity === QuestionarioRespostaParticipante) return mockRespostaRepository;
        return { count: jest.fn().mockResolvedValue(0) };
      }),
      createQueryBuilder: jest.fn().mockReturnValue({
        insert: jest.fn().mockReturnThis(),
        into: jest.fn().mockReturnThis(),
        values: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({}),
      }),
    };

    // Configurando o transaction
    mockQuestionarioRepository.manager.transaction = jest
      .fn()
      .mockImplementation(async (cb) => {
        return await cb(mockTransactionManager);
      });

    eventEmitter = { emit: jest.fn() };

    mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };



    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestionarioService,
        {
          provide: getRepositoryToken(Questionario),
          useValue: mockQuestionarioRepository,
        },
        {
          provide: getRepositoryToken(QuestionarioPerguntas),
          useValue: mockPerguntasRepository,
        },
        {
          provide: getRepositoryToken(QuestionarioRespostaParticipante),
          useValue: mockRespostaRepository,
        },
        {
          provide: EventEmitter2,
          useValue: eventEmitter,
        },
        { provide: AppI18nService, useValue: mockAppI18nService },
      ],
    }).compile();

    service = module.get<QuestionarioService>(QuestionarioService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('enviarResposta', () => {
    const defaultQuestionario = { id: 'q1', eventoId: 'e1', ativo: true };
    const defaultParticipanteId = 'p1';
    const defaultRespostas: EnviarRespostaDto[] = [
      { perguntaId: 'pergunta1', resposta: 'Resposta 1' }
    ];

    it('deve enviar respostas com sucesso', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue(defaultQuestionario);
      mockPerguntasRepository.count.mockResolvedValue(1);
      mockRespostaRepository.count.mockResolvedValue(0);

      const result = await service.enviarResposta(defaultParticipanteId, 'q1', defaultRespostas);

      expect(result).toBe('mobile.QUESTIONARIO.RESPOSTAS_ENVIADAS');
      expect(mockQuestionarioRepository.manager.transaction).toHaveBeenCalled();
      expect(mockTransactionManager.createQueryBuilder).toHaveBeenCalled();
      expect(eventEmitter.emit).toHaveBeenCalledWith('acao.participante', {
        participanteId: defaultParticipanteId,
        acaoCategoria: ParticipanteAcaoCategoriaEnum.ResponderQuestionario,
        entidadeId: 'q1',
        eventoId: 'e1',
      });
    });

    it('deve lançar erro se perguntas estiverem duplicadas no payload', async () => {
      const duplicadas = [
        { perguntaId: 'p1', resposta: 'r1' },
        { perguntaId: 'p1', resposta: 'r2' }
      ];
      await expect(service.enviarResposta('p1', 'q1', duplicadas as any))
        .rejects.toThrow(new BadRequestException('mobile.QUESTIONARIO.PERGUNTAS_DUPLICADAS'));
    });

    it('deve lançar erro se questionário não for encontrado', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue(null);

      await expect(service.enviarResposta(defaultParticipanteId, 'q1', defaultRespostas))
        .rejects.toThrow(new BadRequestException('mobile.QUESTIONARIO.NAO_ENCONTRADO'));
    });

    it('deve lançar erro se alguma pergunta não pertencer ao questionário', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue(defaultQuestionario);
      mockPerguntasRepository.count.mockResolvedValue(0);

      await expect(service.enviarResposta(defaultParticipanteId, 'q1', defaultRespostas))
        .rejects.toThrow(new BadRequestException('mobile.QUESTIONARIO.PERGUNTAS_NAO_ENCONTRADAS'));
    });

    it('deve lançar erro se o participante já respondeu', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue(defaultQuestionario);
      mockPerguntasRepository.count.mockResolvedValue(1);
      mockRespostaRepository.count.mockResolvedValue(1); // Já existe resposta

      await expect(service.enviarResposta(defaultParticipanteId, 'q1', defaultRespostas))
        .rejects.toThrow(new BadRequestException('mobile.QUESTIONARIO.JA_RESPONDIDO'));
    });
  });

  describe('encontrarQuestionariosEvento', () => {
    it('deve retornar questionários com flag respondido', async () => {
      const questionarioMock = { id: 'q1', eventoId: 'e1' };
      const fakeQB = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        setParameter: jest.fn().mockReturnThis(),
        getRawAndEntities: jest.fn().mockResolvedValue({
          entities: [questionarioMock],
          raw: [{ respondido: true }]
        }),
      };
      mockQuestionarioRepository.createQueryBuilder.mockReturnValue(fakeQB);

      const result = await service.encontrarQuestionariosEvento('e1', 'p1');
      expect(result).toHaveLength(1);
      expect(result[0].respondido).toBe(true);
    });
  });

  describe('obterDetalhesQuestionario', () => {
    it('deve retornar o questionário completo se encontrado', async () => {
      const questionarioMock = {
        id: 'questionario123',
        deletedAt: null,
        perguntas: [{ id: 'p1', respostas: [] }],
        tags: [],
      };

      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(questionarioMock),
      };

      mockQuestionarioRepository.createQueryBuilder.mockReturnValue(queryBuilderMock);

      const result = await service.obterDetalhesQuestionario(
        'questionario123',
        'participante123'
      );

      expect(result.id).toBe('questionario123');
      expect(result.perguntas).toBeDefined();
    });

    it('deve lançar exceção se questionário não for encontrado', async () => {
      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };

      mockQuestionarioRepository.createQueryBuilder.mockReturnValue(queryBuilderMock);

      await expect(service.obterDetalhesQuestionario('id-invalido', 'p1'))
        .rejects.toThrow(new BadRequestException('mobile.QUESTIONARIO.NAO_ENCONTRADO'));
    });
  });
});
