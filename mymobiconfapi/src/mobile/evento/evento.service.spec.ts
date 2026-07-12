import { Test, TestingModule } from '@nestjs/testing';
import { EventoService } from './evento.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Evento } from '../../core/entities/evento/evento.entity';
import { EventoParticipante } from '../../core/entities/evento/evento-participante.entity';
import { EventoPatrocinadores } from '../../core/entities/evento/evento-patrocinadores.entity';
import { EventoComentarios } from '../../core/entities/evento/evento-comentarios.entity';
import { EventoAvisos } from '../../core/entities/evento/evento-avisos.entity';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { Questionario } from '../../core/entities/questionario/questionario.entity';
import { MissaoParticipante } from '../../core/entities/gamificacao/missao-participante.entity';
import { QuestionarioPerguntas } from '../../core/entities/questionario/questionario-perguntas.entity';
import { PatrocinadoresService } from '../patrocinadores/patrocinadores.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { I18nContext } from 'nestjs-i18n';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { EventoCodigo } from 'src/core/entities/evento/evento-codigo.entity';

describe('EventoService', () => {
  let service: EventoService;
  let mockEventoRepository: any;
  let mockEventoParticipanteRepository: any;
  let mockEventoComentariosRepository: any;
  let mockEventoAvisoRepository: any;
  let mockAtividadeRepository: any;
  let mockQuestionarioRepository: any;
  let mockMissaoParticipanteRepository: any;
  let mockPatrocinadoresService: any;
  let eventEmitter: EventEmitter2;
  let mockAppI18nService: any;
  let mockEventoCodigoRepository: any;

  beforeEach(async () => {
    // Helper para mocks de QueryBuilder
    const createMockQueryBuilder = (result: any = []) => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      addGroupBy: jest.fn().mockReturnThis(),
      having: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      setParameter: jest.fn().mockReturnThis(),
      subQuery: jest.fn().mockReturnThis(),
      from: jest.fn().mockReturnThis(),
      getQuery: jest.fn().mockReturnValue('SQL_SUBQUERY'),
      getMany: jest.fn().mockResolvedValue(result),
      getOne: jest
        .fn()
        .mockResolvedValue(Array.isArray(result) ? result[0] : result),
      getRawMany: jest.fn().mockResolvedValue(result),
      getRawAndEntities: jest.fn().mockResolvedValue({
        entities: (Array.isArray(result) ? result : [result]).map(e => Object.assign(new Evento(), e)),
        raw: (Array.isArray(result) ? result : [result]).map(e => ({
          ...e,
          evento_id: e.id,
          precisaCodigo: false
        })),
      }),
    });

    mockEventoRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(createMockQueryBuilder([])),
      findOneBy: jest.fn(),
    };

    mockEventoParticipanteRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    };

    mockEventoComentariosRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(createMockQueryBuilder([])),
    };

    mockEventoAvisoRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(createMockQueryBuilder([])),
    };

    mockAtividadeRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(createMockQueryBuilder([])),
    };

    mockQuestionarioRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(createMockQueryBuilder([])),
    };

    mockMissaoParticipanteRepository = {
      find: jest.fn().mockResolvedValue([]),
    };

    mockEventoCodigoRepository = {
      findOneBy: jest.fn(),
      save: jest.fn(),
    };

    mockPatrocinadoresService = {
      encontrarPatrocinadoresPorEventoMobile: jest.fn().mockResolvedValue([]),
    };

    mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };

    jest.spyOn(I18nContext, 'current').mockReturnValue({
      lang: 'pt',
    } as any);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventoService,
        { provide: getRepositoryToken(Evento), useValue: mockEventoRepository },
        {
          provide: getRepositoryToken(EventoParticipante),
          useValue: mockEventoParticipanteRepository,
        },
        { provide: getRepositoryToken(EventoPatrocinadores), useValue: {} },
        {
          provide: getRepositoryToken(EventoComentarios),
          useValue: mockEventoComentariosRepository,
        },
        {
          provide: getRepositoryToken(EventoAvisos),
          useValue: mockEventoAvisoRepository,
        },
        {
          provide: getRepositoryToken(Atividade),
          useValue: mockAtividadeRepository,
        },
        {
          provide: getRepositoryToken(Questionario),
          useValue: mockQuestionarioRepository,
        },
        { provide: getRepositoryToken(QuestionarioPerguntas), useValue: {} },
        {
          provide: getRepositoryToken(MissaoParticipante),
          useValue: mockMissaoParticipanteRepository,
        },
        { provide: PatrocinadoresService, useValue: mockPatrocinadoresService },
        { provide: EventEmitter2, useValue: { emit: jest.fn() } },
        { provide: AppI18nService, useValue: mockAppI18nService },
        {
          provide: getRepositoryToken(EventoCodigo),
          useValue: mockEventoCodigoRepository,
        },
      ],
    }).compile();

    service = module.get<EventoService>(EventoService);
    eventEmitter = module.get<EventEmitter2>(EventEmitter2);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('encontrarEventosPublicos', () => {
    it('deve retornar eventos públicos ativos sem filtro de nome', async () => {
      const eventosMock = [{ id: 'e1', nome: 'Evento 1' }];
      const qb = mockEventoRepository.createQueryBuilder();
      qb.getRawAndEntities.mockResolvedValue({
        entities: eventosMock.map(e => Object.assign(new Evento(), e)),
        raw: [{ evento_id: 'e1', precisaCodigo: false }],
      });
      mockEventoRepository.createQueryBuilder.mockReturnValue(qb);

      const result = await service.encontrarEventosPublicos('');

      expect(qb.where).toHaveBeenCalledWith('evento.ativo = true');
      expect(qb.andWhere).toHaveBeenCalledWith('evento.deletedAt IS NULL');
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('e1');
      expect((result[0] as any).precisaCodigo).toBeDefined();
    });

    it('deve filtrar eventos por nome quando fornecido', async () => {
      const eventosMock = [{ id: 'e1', nome: 'Evento Teste' }];
      const qb = mockEventoRepository.createQueryBuilder();
      qb.getRawAndEntities.mockResolvedValue({
        entities: eventosMock.map(e => Object.assign(new Evento(), e)),
        raw: [{ evento_id: 'e1', precisaCodigo: false }],
      });
      mockEventoRepository.createQueryBuilder.mockReturnValue(qb);

      const result = await service.encontrarEventosPublicos('Teste');

      expect(qb.where).toHaveBeenCalledWith('evento.ativo = true');
      // Verifica se o andWhere foi chamado para o filtro de nome (além do deletedAt)
      expect(qb.andWhere).toHaveBeenCalledTimes(2);
      expect(qb.orderBy).toHaveBeenCalledWith('evento.createdAt', 'DESC');
      expect(result).toHaveLength(1);
    });
  });

  describe('encontrarEventosParticipante', () => {
    it('deve retornar lista separada de inscritos e não inscritos', async () => {
      // Define explicitly separate objects
      const qbInscritos: any = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        setParameter: jest.fn().mockReturnThis(),
        getRawAndEntities: jest.fn().mockResolvedValue({
          entities: [Object.assign(new Evento(), { id: 'evInscrito' })],
          raw: [{ evento_id: 'evInscrito', precisaCodigo: false }],
        }),
      };

      const qbNaoInscritos: any = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        setParameter: jest.fn().mockReturnThis(),
        getRawAndEntities: jest.fn().mockResolvedValue({
          entities: [Object.assign(new Evento(), { id: 'evNaoInscrito' })],
          raw: [{ evento_id: 'evNaoInscrito', precisaCodigo: false }],
        }),
      };

      // Reset default mock to ensure strict sequence
      mockEventoRepository.createQueryBuilder.mockReset();
      mockEventoRepository.createQueryBuilder
        .mockReturnValueOnce(qbInscritos)
        .mockReturnValueOnce(qbNaoInscritos);

      const result = await service.encontrarEventosParticipante('p1');

      expect(result.eventosInscritos).toHaveLength(1);
      expect(result.eventosInscritos[0].id).toBe('evInscrito');
      expect(result.eventos).toHaveLength(1);
      expect(result.eventos[0].id).toBe('evNaoInscrito');
    });
  });

  describe('obtemDadosHome', () => {
    it('deve agregar dados da home corretamente', async () => {
      // Mock Evento
      const eventoMock = {
        id: 'e1',
        gamificacoes: [{ id: 'g1' }],
        patrocinadores: [],
        comentarios: [],
        avisos: [],
      };
      const qbEvento = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(eventoMock),
      };
      // Reset and setup specific return for `getOne` call inside obtemDadosHome
      mockEventoRepository.createQueryBuilder.mockReturnValue(qbEvento);

      // Mock Avisos
      const avisosMock = [{ id: 'aviso1' }];
      const qbAvisos = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(avisosMock),
      };
      mockEventoAvisoRepository.createQueryBuilder.mockReturnValue(qbAvisos);

      // Mock Comentarios
      const comentariosMock = [{ id: 'comentario1', mensagem: 'msg' }];
      const qbComentarios = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(comentariosMock),
      };
      mockEventoComentariosRepository.createQueryBuilder.mockReturnValue(
        qbComentarios
      );

      // Mock Patrocinadores (Service)
      const patrocinadoresMock = [{ id: 'pat1', nome: 'Pat1' }];
      mockPatrocinadoresService.encontrarPatrocinadoresPorEventoMobile.mockResolvedValue(
        patrocinadoresMock
      );

      // Mock Questionarios
      const questionariosMock = [{ id: 'q1', titulo: 'Quest1' }];
      const qbQuestionarios = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        addGroupBy: jest.fn().mockReturnThis(),
        having: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(questionariosMock),
      };
      mockQuestionarioRepository.createQueryBuilder.mockReturnValue(
        qbQuestionarios
      );

      // Mock Atividades
      // First call returns 1 active activity. Second call (futures) returns empty to prevent duplicates in test.
      const atividadesRawMock = [{ id: 'atv1', tags: '[]' }];
      const qbAtividades = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        addGroupBy: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getRawMany: jest
          .fn()
          .mockResolvedValueOnce(atividadesRawMock) // Quentes
          .mockResolvedValueOnce([]), // Futuras
      };
      mockAtividadeRepository.createQueryBuilder.mockReturnValue(qbAtividades);

      // Mock Missoes
      const missoesMock = [{ id: 'missao1' }];
      mockMissaoParticipanteRepository.find.mockResolvedValue(missoesMock);

      const result = await service.obtemDadosHome('e1', 'p1');

      expect(result.atividades).toHaveLength(1);
      expect(result.patrocinadores).toHaveLength(1);
      expect(result.avisos).toHaveLength(1);
      // expect(result.questionarios).toHaveLength(1); // Mapped?
      expect(result.missoes).toHaveLength(1);
      expect(result.opinioes).toHaveLength(1);
    });

    it('deve lançar exceção se evento não encontrado na home', async () => {
      const qbEvento = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };
      mockEventoRepository.createQueryBuilder.mockReturnValue(qbEvento);

      await expect(service.obtemDadosHome('e1', 'p1')).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('subscribeEvento', () => {
    it('deve inscrever participante', async () => {
      mockEventoRepository.findOneBy.mockResolvedValue({ id: 'e1' });
      mockEventoParticipanteRepository.findOne.mockResolvedValue(null);

      await service.subscribeEvento('e1', { id: 'p1' } as any, {} as any);
      expect(mockEventoParticipanteRepository.save).toHaveBeenCalled();
    });

    it('deve lançar erro se evento não existe', async () => {
      mockEventoRepository.findOneBy.mockResolvedValue(null);
      await expect(
        service.subscribeEvento('e1', { id: 'p1' } as any, {} as any)
      ).rejects.toThrow(new BadRequestException('mobile.EVENTO.NAO_EXISTE'));
    });

    it('deve lançar erro se já inscrito', async () => {
      mockEventoRepository.findOneBy.mockResolvedValue({ id: 'e1' });
      mockEventoParticipanteRepository.findOne.mockResolvedValue({ id: 'ep1' });

      await expect(
        service.subscribeEvento('e1', { id: 'p1' } as any, {} as any)
      ).rejects.toThrow(
        new BadRequestException('mobile.EVENTO.JA_INSCRITO')
      );
    });
  });

  describe('unsubscribeEvento', () => {
    it('deve cancelar inscrição', async () => {
      mockEventoParticipanteRepository.findOne.mockResolvedValue({ id: 'ep1' });

      await service.unsubscribeEvento('e1', 'p1');
      expect(mockEventoParticipanteRepository.delete).toHaveBeenCalledWith(
        'ep1'
      );
    });

    it('deve lançar erro se inscrição não existe', async () => {
      mockEventoParticipanteRepository.findOne.mockResolvedValue(null);

      await expect(service.unsubscribeEvento('e1', 'p1')).rejects.toThrow(
        new BadRequestException('mobile.EVENTO.INSCRICAO_NAO_ENCONTRADA')
      );
    });
  });

  describe('obterCacheVersion', () => {
    const mockQueryBuilder = (resultado: any) => ({
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      leftJoinAndSelect: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue(resultado),
    });

    it('deve retornar o cacheVersion quando existe cache', async () => {
      const eventoMock = { id: 'e1', cache: { cacheVersion: 3 } };
      mockEventoRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder(eventoMock)
      );

      const result = await service.obterCacheVersion('e1');
      expect(result).toBe(3);
    });

    it('deve lançar NotFoundException quando não há cache para o evento', async () => {
      const eventoMock = { id: 'e1', cache: null };
      mockEventoRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder(eventoMock)
      );

      await expect(service.obterCacheVersion('e1')).rejects.toThrow(
        NotFoundException
      );
    });

    it('deve lançar NotFoundException se o evento não for encontrado', async () => {
      mockEventoRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder(null)
      );

      await expect(service.obterCacheVersion('inexistente')).rejects.toThrow(
        NotFoundException
      );
    });
  });
});
