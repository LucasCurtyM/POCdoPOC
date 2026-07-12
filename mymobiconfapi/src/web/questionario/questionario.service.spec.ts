import { Test, TestingModule } from '@nestjs/testing';
import { EventoCacheService } from '../evento/evento-cache.service';
import { QuestionarioService } from './questionario.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Questionario } from '../../core/entities/questionario/questionario.entity';
import { Evento } from '../../core/entities/evento/evento.entity';
import { QuestionarioPerguntas } from '../../core/entities/questionario/questionario-perguntas.entity';
import { QuestionarioPerguntaOpcoes } from '../../core/entities/questionario/questionario-pergunta-opcoes.entity';
import { Tag } from '../../core/entities/tag/tag.entity';
import { BadRequestException } from '@nestjs/common';
import { PreencherQuestionarioDto } from './dto/preencher-questionario.dto';
import { AtualizarQuestionarioDto } from './dto/atualizar-questionario.dto';
import { ClienteOrganizadores } from '../../core/entities/cliente/cliente-organizadores.entity';
import { Repository } from 'typeorm';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

describe('QuestionarioService', () => {
  let service: QuestionarioService;
  let questionarioRepository: Repository<Questionario>;
  let eventoRepository: Repository<Evento>;
  let perguntasRepository: Repository<QuestionarioPerguntas>;
  let perguntaOpcoesRepository: Repository<QuestionarioPerguntaOpcoes>;
  let tagRepository: Repository<Tag>;

  const mockQuestionarioRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
    softDelete: jest.fn(),
  };

  const mockEventoRepository = {
    findOne: jest.fn(),
  };

  const mockPerguntasRepository = {
    save: jest.fn(),
    delete: jest.fn(),
  };

  const mockPerguntaOpcoesRepository = {
    save: jest.fn(),
    delete: jest.fn(),
  };

  const mockTagRepository = {
    findOne: jest.fn(),
  };

  const mockAppI18nService = {
    t: jest.fn().mockImplementation((key) => key),
  };

  const mockEventoCacheService = {
    invalidarCache: jest.fn(),
  };

  const mockOrganizador = {
    id: 'organizador-id',
    clienteId: 'cliente-id',
  } as ClienteOrganizadores;

  const mockEvento = {
    id: 'evento-id',
    clienteId: 'cliente-id',
  } as Evento;

  const mockQuestionario = {
    id: 'questionario-id',
    eventoId: 'evento-id',
    evento: mockEvento,
    perguntas: [],
    tags: [],
    ativo: true,
  } as unknown as Questionario;

  beforeEach(async () => {


    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestionarioService,
        {
          provide: getRepositoryToken(Questionario),
          useValue: mockQuestionarioRepository,
        },
        {
          provide: getRepositoryToken(Evento),
          useValue: mockEventoRepository,
        },
        {
          provide: getRepositoryToken(QuestionarioPerguntas),
          useValue: mockPerguntasRepository,
        },
        {
          provide: getRepositoryToken(QuestionarioPerguntaOpcoes),
          useValue: mockPerguntaOpcoesRepository,
        },
        {
          provide: getRepositoryToken(Tag),
          useValue: mockTagRepository,
        },
        {
          provide: AppI18nService,
          useValue: mockAppI18nService,
        },
        {
          provide: EventoCacheService,
          useValue: mockEventoCacheService,
        },
      ],
    }).compile();

    service = module.get<QuestionarioService>(QuestionarioService);
    questionarioRepository = module.get(getRepositoryToken(Questionario));
    eventoRepository = module.get(getRepositoryToken(Evento));
    perguntasRepository = module.get(getRepositoryToken(QuestionarioPerguntas));
    perguntaOpcoesRepository = module.get(
      getRepositoryToken(QuestionarioPerguntaOpcoes)
    );
    tagRepository = module.get(getRepositoryToken(Tag));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('deve ser definido', () => {
    expect(service).toBeDefined();
  });

  describe('preencherQuestionario', () => {
    const dto = new PreencherQuestionarioDto();
    dto.perguntas = [{ pergunta: 'P1', aberta: true, opcoes: [] }];

    it('deve preencher o questionário com sucesso', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue(mockQuestionario);
      mockPerguntasRepository.save.mockResolvedValue({ id: 'p1' });

      const result = await service.preencherQuestionario(
        'organizador-id',
        'questionario-id',
        dto
      );

      expect(result).toBe('web.QUESTIONARIO.PREENCHIDO_SUCESSO');
      expect(mockPerguntasRepository.save).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException se o questionário não for encontrado', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue(null);

      await expect(
        service.preencherQuestionario('org-id', 'q-id', dto)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se já existirem respostas', async () => {
      const qWithAnswers = {
        ...mockQuestionario,
        perguntas: [{ respostas: [{ id: 'r1' }] }],
      };
      mockQuestionarioRepository.findOne.mockResolvedValue(qWithAnswers);

      await expect(
        service.preencherQuestionario('org-id', 'q-id', dto)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('preencherTagsQuestionario', () => {
    it('deve preencher as tags com sucesso', async () => {
      mockTagRepository.findOne.mockResolvedValue({ id: 'tag-id' });
      mockQuestionarioRepository.save.mockResolvedValue({});

      const result = await service.preencherTagsQuestionario(mockQuestionario, [
        'tag-id',
      ]);

      expect(result).toBe('web.QUESTIONARIO.TAGS_ATUALIZADAS');
    });

    it('deve lançar BadRequestException se a tag não for encontrada', async () => {
      mockTagRepository.findOne.mockResolvedValue(null);

      await expect(
        service.preencherTagsQuestionario(mockQuestionario, ['tag-id'])
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('encontrarQuestionariosEvento', () => {
    it('deve retornar questionários paginados', async () => {
      mockEventoRepository.findOne.mockResolvedValue(mockEvento);

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[mockQuestionario], 1]),
      };
      mockQuestionarioRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder
      );

      const result = await service.encontrarQuestionariosEvento(
        'evento-id',
        {},
        'cliente-id'
      );

      expect(result.totalItems).toBe(1);
    });

    it('deve lançar BadRequestException se o evento não for encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.encontrarQuestionariosEvento('evento-id', {}, 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se tentar acessar recurso de outro cliente', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        ...mockEvento,
        clienteId: 'other-id',
      });
      await expect(
        service.encontrarQuestionariosEvento('evento-id', {}, 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('encontrarQuestionarioPorId', () => {
    it('deve retornar um questionário', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(mockQuestionario),
      };
      mockQuestionarioRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder
      );

      const result = await service.encontrarQuestionarioPorId(
        'q-id',
        'cliente-id'
      );
      expect(result).toBeInstanceOf(Questionario);
    });

    it('deve lançar BadRequestException se não encontrado', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };
      mockQuestionarioRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder
      );

      await expect(
        service.encontrarQuestionarioPorId('q-id', 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se tentar acessar recurso de outro cliente', async () => {
      const mockQ = { ...mockQuestionario, evento: { clienteId: 'other' } };
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(mockQ),
      };
      mockQuestionarioRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder
      );

      await expect(
        service.encontrarQuestionarioPorId('q-id', 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('atualizarQuestionario', () => {
    const updateDto = new AtualizarQuestionarioDto();
    updateDto.id = 'q-id';
    updateDto.perguntas = [];
    updateDto.tagIds = [];

    it('deve atualizar com sucesso', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue(mockQuestionario);
      mockQuestionarioRepository.save.mockResolvedValue(mockQuestionario);

      // Mock internal calls
      jest.spyOn(service, 'preencherQuestionario').mockResolvedValue('OK');
      jest.spyOn(service, 'preencherTagsQuestionario').mockResolvedValue('OK');

      const result = await service.atualizarQuestionario(
        mockOrganizador,
        updateDto
      );
      expect(result).toBe('web.QUESTIONARIO.ATUALIZADO_SUCESSO');
      expect(mockEventoCacheService.invalidarCache).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException se questionário não encontrado', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue(null);
      await expect(
        service.atualizarQuestionario(mockOrganizador, updateDto)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se tentar atualizar questionário de outro cliente', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue({
        ...mockQuestionario,
        evento: { clienteId: 'outro' },
      });
      await expect(
        service.atualizarQuestionario(mockOrganizador, updateDto)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('atualizaStatusQuestionario', () => {
    it('deve alternar o status', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue(mockQuestionario);
      mockQuestionarioRepository.save.mockResolvedValue({});

      const result = await service.atualizaStatusQuestionario(
        'q-id',
        mockOrganizador
      );
      expect(result).toBe('web.QUESTIONARIO.STATUS_ATUALIZADO');
      expect(mockEventoCacheService.invalidarCache).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException se o questionário não for encontrado', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue(null);
      await expect(
        service.atualizaStatusQuestionario('q-id', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se tentar atualizar status de questionário de outro cliente', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue({
        ...mockQuestionario,
        evento: { clienteId: 'outro' },
      });
      await expect(
        service.atualizaStatusQuestionario('q-id', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('removerQuestionario', () => {
    it('deve remover o questionário', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue(mockQuestionario);
      mockQuestionarioRepository.save.mockResolvedValue({});
      mockQuestionarioRepository.softDelete.mockResolvedValue({});

      const result = await service.removerQuestionario('q-id', mockOrganizador);
      expect(result).toBe('web.QUESTIONARIO.REMOVIDO_SUCESSO');
      expect(mockEventoCacheService.invalidarCache).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException se o questionário não for encontrado', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue(null);
      await expect(
        service.removerQuestionario('q-id', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se tentar remover questionário de outro cliente', async () => {
      mockQuestionarioRepository.findOne.mockResolvedValue({
        ...mockQuestionario,
        evento: { clienteId: 'outro' },
      });
      await expect(
        service.removerQuestionario('q-id', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });
});
