import { Test, TestingModule } from '@nestjs/testing';
import { GamificacaoService } from './gamificacao.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NumeroSorteio } from '../../core/entities/gamificacao/numero-sorteio.entity';
import { MissaoCategoria } from '../../core/entities/gamificacao/missao-categoria.entity';
import { Gamificacao } from '../../core/entities/gamificacao/gamificacao.entity';
import { Evento } from '../../core/entities/evento/evento.entity';
import { MissaoParticipante } from '../../core/entities/gamificacao/missao-participante.entity';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { QrCodeConfirmacaoPresenca } from '../../core/entities/qrcode/qrcode_confirmacao_presenca';
import { NumeroSorteado } from '../../core/entities/gamificacao/numero-sorteado.entity';
import { Tag } from '../../core/entities/tag/tag.entity';
import { Participante } from '../../core/entities/participante/participante.entity';
import { DataSource } from 'typeorm';
import { CryptoService } from '../../core/modules/crypto/crypto.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BadRequestException } from '@nestjs/common';
import { ConfigurarGamificacaoDto } from './dto/configura-gamificacao.dto';
import { ClienteOrganizadores } from '../../core/entities/cliente/cliente-organizadores.entity';
import { OrderEnum } from '../../core/utils/paginacao.dto';
import { I18nContext, I18nService } from 'nestjs-i18n';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { EventoCacheService } from '../evento/evento-cache.service';

describe('GamificacaoService', () => {
  let service: GamificacaoService;
  let mockSorteioRepository: any;
  let mockMissaoCategoriaRepository: any;
  let mockGamificacaoRepository: any;
  let mockEventoRepository: any;
  let mockMissaoParticipanteRepository: any;
  let mockAtividadeRepository: any;
  let mockQrCodeConfirmacaoRepository: any;
  let mockNumeroSorteadoRepository: any;
  let mockTagRepository: any;
  let mockParticipanteRepository: any;
  let mockCryptoService: any;
  let mockDataSource: any;
  let mockEventEmitter: any;
  let mockQueryRunner: any;
  let mockEventoCacheService: any;

  const mockOrganizador = {
    id: 'organizador123',
    clienteId: 'cliente123',
  } as ClienteOrganizadores;

  const mockI18nService = {
    t: jest.fn().mockImplementation((key) => key),
  };

  const mockAppI18nService = {
    t: jest.fn().mockImplementation((key) => key),
  };

  beforeEach(async () => {
    const mockDeleteQueryBuilder = {
      delete: jest.fn().mockReturnThis(),
      from: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      execute: jest.fn().mockResolvedValue({}),
    };
    const mockInsertQueryBuilder = {
      insert: jest.fn().mockReturnThis(),
      into: jest.fn().mockReturnThis(),
      values: jest.fn().mockReturnThis(),
      execute: jest.fn().mockResolvedValue({}),
    };

    mockQueryRunner = {
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: {
        findOneBy: jest.fn(),
        findOne: jest.fn(),
        find: jest.fn(),
        findBy: jest.fn(),
        save: jest.fn(),
        delete: jest.fn(),
        createQueryBuilder: jest.fn().mockReturnValue({
          ...mockDeleteQueryBuilder,
          ...mockInsertQueryBuilder,
        }),
      },
    };

    mockDataSource = {
      createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
    };

    mockEventoRepository = {
      findOne: jest.fn(),
    };

    mockGamificacaoRepository = {
      createQueryBuilder: jest.fn(),
      findOne: jest.fn(),
      delete: jest.fn(),
    };

    mockMissaoCategoriaRepository = {
      find: jest.fn(),
    };

    mockTagRepository = {
      findOne: jest.fn(),
      findBy: jest.fn(),
    };

    mockSorteioRepository = {};
    mockMissaoParticipanteRepository = {};
    mockAtividadeRepository = {};
    mockQrCodeConfirmacaoRepository = {};
    mockNumeroSorteadoRepository = {};
    mockParticipanteRepository = {};

    mockCryptoService = {
      generateRandomUUIID: jest.fn(),
    };
    mockEventEmitter = {
      emit: jest.fn(),
    };
    mockEventoCacheService = {
      invalidarCache: jest.fn(),
    };

    jest.spyOn(I18nContext, 'current').mockReturnValue({
      lang: 'pt',
    } as any);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GamificacaoService,
        {
          provide: getRepositoryToken(NumeroSorteio),
          useValue: mockSorteioRepository,
        },
        {
          provide: getRepositoryToken(MissaoCategoria),
          useValue: mockMissaoCategoriaRepository,
        },
        {
          provide: getRepositoryToken(Gamificacao),
          useValue: mockGamificacaoRepository,
        },
        {
          provide: getRepositoryToken(Evento),
          useValue: mockEventoRepository,
        },
        {
          provide: getRepositoryToken(MissaoParticipante),
          useValue: mockMissaoParticipanteRepository,
        },
        {
          provide: getRepositoryToken(Atividade),
          useValue: mockAtividadeRepository,
        },
        {
          provide: getRepositoryToken(QrCodeConfirmacaoPresenca),
          useValue: mockQrCodeConfirmacaoRepository,
        },
        {
          provide: getRepositoryToken(NumeroSorteado),
          useValue: mockNumeroSorteadoRepository,
        },
        {
          provide: getRepositoryToken(Tag),
          useValue: mockTagRepository,
        },
        {
          provide: getRepositoryToken(Participante),
          useValue: mockParticipanteRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: CryptoService,
          useValue: mockCryptoService,
        },
        {
          provide: EventEmitter2,
          useValue: mockEventEmitter,
        },
        {
          provide: I18nService,
          useValue: mockI18nService,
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

    service = module.get<GamificacaoService>(GamificacaoService);
  });

  describe('configurarGamificacao', () => {
    it('deve lançar exceção se evento não encontrado', async () => {
      mockQueryRunner.manager.findOneBy.mockResolvedValue(null);
      await expect(
        service.configurarGamificacao(
          new ConfigurarGamificacaoDto(),
          'evento1',
          mockOrganizador
        )
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se evento de outro cliente', async () => {
      mockQueryRunner.manager.findOneBy.mockResolvedValue({
        id: 'evento1',
        clienteId: 'outro',
      });
      await expect(
        service.configurarGamificacao(
          new ConfigurarGamificacaoDto(),
          'evento1',
          mockOrganizador
        )
      ).rejects.toThrow(BadRequestException);
    });

    it('deve configurar gamificação com sucesso', async () => {
      const dto = new ConfigurarGamificacaoDto();
      dto.ativo = true;
      dto.missoesEventoConfig = [];
      dto.tagIds = ['tag1'];

      mockQueryRunner.manager.findOneBy.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
      });
      mockTagRepository.findOne.mockResolvedValue({ id: 'tag1' });
      mockQueryRunner.manager.save.mockResolvedValue({});
      mockQueryRunner.manager.find.mockResolvedValue([]);

      const result = await service.configurarGamificacao(
        dto,
        'evento1',
        mockOrganizador
      );
      expect(result).toBe('web.GAMIFICACAO.CONFIGURADA_SUCESSO');
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });

    it('deve lançar exceção se tag não encontrada', async () => {
      const dto = new ConfigurarGamificacaoDto();
      dto.tagIds = ['tag1'];

      mockQueryRunner.manager.findOneBy.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
      });
      mockTagRepository.findOne.mockResolvedValue(null);

      await expect(
        service.configurarGamificacao(dto, 'evento1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se gamificação não encontrada', async () => {
      const dto = new ConfigurarGamificacaoDto();
      dto.gamificationId = 'g1';

      mockQueryRunner.manager.findOneBy.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
      });
      // Mock findOne for Gamificacao to null
      mockQueryRunner.manager.findOne.mockResolvedValue(null);

      await expect(
        service.configurarGamificacao(dto, 'evento1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se gamificação já em uso (ao alterar missões)', async () => {
      const dto = new ConfigurarGamificacaoDto();
      dto.gamificationId = 'g1';
      dto.missoesEventoConfig = [];

      mockQueryRunner.manager.findOneBy.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
      });

      const gamificacaoEmUso = {
        id: 'g1',
        missoes: [
          {
            id: 'm1',
            missoesParticipante: [{ id: 'mp1' }],
          },
        ],
      };

      mockQueryRunner.manager.findOne.mockResolvedValue(gamificacaoEmUso);
      mockQueryRunner.manager.save.mockResolvedValue(gamificacaoEmUso);
      mockQueryRunner.manager.find.mockResolvedValue([]); // Categorias

      await expect(
        service.configurarGamificacao(dto, 'evento1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se categoria de missão inválida', async () => {
      const dto = new ConfigurarGamificacaoDto();
      dto.missoesEventoConfig = [
        { categoriaId: 'cat1', n: 1, entidadeId: 'ent1', dia: '2024-03-20' },
      ];

      mockQueryRunner.manager.findOneBy.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
      });
      mockQueryRunner.manager.save.mockResolvedValue({});
      mockQueryRunner.manager.find.mockResolvedValue([]); // Nenhuma categoria retornada

      await expect(
        service.configurarGamificacao(dto, 'evento1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('obtemCategoriasMissao', () => {
    it('deve retornar categorias', async () => {
      mockMissaoCategoriaRepository.find.mockResolvedValue([]);
      await service.obtemCategoriasMissao();
      expect(mockMissaoCategoriaRepository.find).toHaveBeenCalled();
    });
  });

  describe('getGamificacoes', () => {
    it('deve lançar exceção se evento não encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.getGamificacoes('evento1', {}, 'cliente123')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar gamificações paginadas', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
      });
      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      };
      mockGamificacaoRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      await service.getGamificacoes(
        'evento1',
        { page: 1, limit: 10, order: OrderEnum.ASC },
        'cliente123'
      );
      expect(queryBuilderMock.getManyAndCount).toHaveBeenCalled();
    });

    it('deve lançar exceção se cliente não autorizado', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'outroCliente',
      });
      await expect(
        service.getGamificacoes('evento1', {}, 'cliente123')
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getGamificacao', () => {
    it('deve retornar gamificação', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue({
        id: 'g1',
        evento: { clienteId: 'cliente123' },
      });
      const result = await service.getGamificacao('g1', 'cliente123');
      expect(result.id).toBe('g1');
    });

    it('deve lançar exceção se não encontrado', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue(null);
      await expect(service.getGamificacao('g1', 'cliente123')).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve lançar exceção se cliente não autorizado', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue({
        id: 'g1',
        evento: { clienteId: 'outroCliente' },
      });
      await expect(service.getGamificacao('g1', 'cliente123')).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('removerGamificacao', () => {
    it('deve lançar exceção se gamificação não encontrada', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.removerGamificacao('g1', 'cliente123')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve remover gamificação com sucesso', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue({
        id: 'g1',
        evento: { clienteId: 'cliente123' },
        missoes: [{ missoesParticipante: [] }],
      });
      mockGamificacaoRepository.delete.mockResolvedValue({});

      const result = await service.removerGamificacao('g1', 'cliente123');
      expect(result).toBe('web.GAMIFICACAO.EXCLUIDA_SUCESSO');
    });

    it('deve lançar exceção se cliente não autorizado', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue({
        id: 'g1',
        evento: { clienteId: 'outroCliente' },
      });
      await expect(
        service.removerGamificacao('g1', 'cliente123')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se gamificação em uso', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue({
        id: 'g1',
        evento: { clienteId: 'cliente123' },
        missoes: [
          {
            missoesParticipante: [{ id: 'mp1' }],
          },
        ],
      });
      await expect(
        service.removerGamificacao('g1', 'cliente123')
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('removerGamificacaoCompleto', () => {
    it('deve lançar exceção se gamificação não encontrada', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.removerGamificacaoCompleto('g1', 'cliente123')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se cliente não autorizado', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue({
        id: 'g1',
        eventoId: 'evento1',
        evento: { clienteId: 'outroCliente' },
      });
      await expect(
        service.removerGamificacaoCompleto('g1', 'cliente123')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve deletar gamificação completamente com sucesso (hard delete)', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue({
        id: 'g1',
        eventoId: 'evento1',
        evento: { clienteId: 'cliente123' },
      });
      // findBy retorna missões e números de sorteio vazios (sem dependências)
      mockQueryRunner.manager.findBy.mockResolvedValue([]);
      mockQueryRunner.manager.delete.mockResolvedValue({});

      const result = await service.removerGamificacaoCompleto('g1', 'cliente123');

      expect(result).toBe('web.GAMIFICACAO.EXCLUIDA_SUCESSO');
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
      // Deletes: NumeroSorteio + Missao + Gamificacao = 3 (sem dependências filhas)
      expect(mockQueryRunner.manager.delete).toHaveBeenCalledTimes(3);
      expect(mockEventoCacheService.invalidarCache).toHaveBeenCalledWith('evento1');
    });

    it('deve deletar gamificação com dependências (missões e sorteios)', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue({
        id: 'g1',
        eventoId: 'evento1',
        evento: { clienteId: 'cliente123' },
      });
      // findBy retorna missões e números de sorteio existentes
      mockQueryRunner.manager.findBy
        .mockResolvedValueOnce([{ id: 'm1' }, { id: 'm2' }])   // Missao
        .mockResolvedValueOnce([{ id: 'ns1' }]);               // NumeroSorteio
      mockQueryRunner.manager.delete.mockResolvedValue({});

      const result = await service.removerGamificacaoCompleto('g1', 'cliente123');

      expect(result).toBe('web.GAMIFICACAO.EXCLUIDA_SUCESSO');
      // Deletes: MissaoParticipante + NumeroSorteado + NumeroSorteio + Missao + Gamificacao = 5
      expect(mockQueryRunner.manager.delete).toHaveBeenCalledTimes(5);
    });

    it('deve fazer rollback em caso de erro na transação', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue({
        id: 'g1',
        eventoId: 'evento1',
        evento: { clienteId: 'cliente123' },
      });
      mockQueryRunner.manager.findBy.mockRejectedValue(new Error('DB Error'));

      await expect(
        service.removerGamificacaoCompleto('g1', 'cliente123')
      ).rejects.toThrow('DB Error');
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });

    it('deve retornar sucesso mesmo se invalidação de cache falhar', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue({
        id: 'g1',
        eventoId: 'evento1',
        evento: { clienteId: 'cliente123' },
      });
      mockQueryRunner.manager.findBy.mockResolvedValue([]);
      mockQueryRunner.manager.delete.mockResolvedValue({});
      mockEventoCacheService.invalidarCache.mockRejectedValue(new Error('Redis down'));

      const result = await service.removerGamificacaoCompleto('g1', 'cliente123');
      expect(result).toBe('web.GAMIFICACAO.EXCLUIDA_SUCESSO');
    });
  });

  describe('reconfigurarGamificacao', () => {
    const baseDto: ConfigurarGamificacaoDto = {
      ativo: true,
      numeroMissoes: 2,
      premio: 'Camiseta',
      missoesEventoConfig: [
        { categoriaId: 'cat1', n: 3, entidadeId: 'ent1', dia: '2024-03-20' },
      ],
    } as ConfigurarGamificacaoDto;

    it('deve lançar exceção se evento não encontrado', async () => {
      mockQueryRunner.manager.findOneBy.mockResolvedValue(null);
      await expect(
        service.reconfigurarGamificacao(baseDto, 'evento1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se cliente não autorizado', async () => {
      mockQueryRunner.manager.findOneBy.mockResolvedValue({
        id: 'evento1',
        clienteId: 'outroCliente',
      });
      await expect(
        service.reconfigurarGamificacao(baseDto, 'evento1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve reconfigurar gamificação existente e reatribuir missões aos participantes', async () => {
      const dto = { ...baseDto, gamificationId: 'g1' };

      // Evento válido
      mockQueryRunner.manager.findOneBy.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
      });

      // Gamificação existente
      mockQueryRunner.manager.findOne.mockResolvedValue({
        id: 'g1',
        tags: [],
        missoes: [{ id: 'm1' }],
      });

      // deletarDependenciasGamificacao chama findBy 2x, depois findBy para categorias
      mockQueryRunner.manager.findBy
        .mockResolvedValueOnce([{ id: 'm1' }])   // Missao (deletarDependencias)
        .mockResolvedValueOnce([])                // NumeroSorteio (deletarDependencias)
        .mockResolvedValueOnce([{ id: 'cat1' }]); // MissaoCategoria

      // Save retorna com id
      mockQueryRunner.manager.save
        .mockResolvedValueOnce({ id: 'g1' }) // save Gamificacao
        .mockResolvedValueOnce([{ id: 'newMissao1', dia: '2024-03-20' }]); // save Missao[]

      // Participantes do evento
      mockQueryRunner.manager.find.mockResolvedValue([
        { participanteId: 'p1' },
        { participanteId: 'p2' },
      ]);

      const result = await service.reconfigurarGamificacao(
        dto as ConfigurarGamificacaoDto,
        'evento1',
        mockOrganizador
      );

      expect(result).toBe('web.GAMIFICACAO.CONFIGURADA_SUCESSO');
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      // Verificar que deletou dependências antigas e inseriu novas missões dos participantes
      expect(mockQueryRunner.manager.createQueryBuilder).toHaveBeenCalled();
      expect(mockEventoCacheService.invalidarCache).toHaveBeenCalledWith('evento1');
    });

    it('deve reconfigurar gamificação sem participantes no evento', async () => {
      const dto = { ...baseDto, gamificationId: 'g1' };

      mockQueryRunner.manager.findOneBy.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
      });
      mockQueryRunner.manager.findOne.mockResolvedValue({
        id: 'g1',
        tags: [],
        missoes: [],
      });
      mockQueryRunner.manager.findBy
        .mockResolvedValueOnce([])                // Missao (deletarDependencias)
        .mockResolvedValueOnce([])                // NumeroSorteio (deletarDependencias)
        .mockResolvedValueOnce([{ id: 'cat1' }]); // MissaoCategoria
      mockQueryRunner.manager.save
        .mockResolvedValueOnce({ id: 'g1' })
        .mockResolvedValueOnce([{ id: 'newMissao1', dia: '2024-03-20' }]);
      mockQueryRunner.manager.find.mockResolvedValue([]); // Sem participantes

      const result = await service.reconfigurarGamificacao(
        dto as ConfigurarGamificacaoDto,
        'evento1',
        mockOrganizador
      );

      expect(result).toBe('web.GAMIFICACAO.CONFIGURADA_SUCESSO');
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });

    it('deve lançar exceção se categoria de missão inválida', async () => {
      const dto = { ...baseDto, gamificationId: 'g1' };

      mockQueryRunner.manager.findOneBy.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
      });
      mockQueryRunner.manager.findOne.mockResolvedValue({
        id: 'g1',
        tags: [],
        missoes: [],
      });
      mockQueryRunner.manager.findBy
        .mockResolvedValueOnce([])   // Missao (deletarDependencias)
        .mockResolvedValueOnce([])   // NumeroSorteio (deletarDependencias)
        .mockResolvedValueOnce([]);  // Nenhuma categoria
      mockQueryRunner.manager.save.mockResolvedValueOnce({ id: 'g1' });

      await expect(
        service.reconfigurarGamificacao(
          dto as ConfigurarGamificacaoDto,
          'evento1',
          mockOrganizador
        )
      ).rejects.toThrow(BadRequestException);
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
    });

    it('deve lançar exceção se tag não encontrada na reconfiguração', async () => {
      const dto = {
        ...baseDto,
        gamificationId: 'g1',
        tagIds: ['tagX', 'tagY'],
      };

      mockQueryRunner.manager.findOneBy.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
      });
      mockQueryRunner.manager.findOne.mockResolvedValue({
        id: 'g1',
        tags: [],
        missoes: [],
      });
      // findBy retorna só 1 tag quando se esperava 2
      mockTagRepository.findBy.mockResolvedValue([{ id: 'tagX' }]);

      await expect(
        service.reconfigurarGamificacao(
          dto as ConfigurarGamificacaoDto,
          'evento1',
          mockOrganizador
        )
      ).rejects.toThrow(BadRequestException);
    });
  });
});
