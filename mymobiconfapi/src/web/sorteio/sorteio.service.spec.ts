import { Test, TestingModule } from '@nestjs/testing';
import { SorteioService } from './sorteio.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NumeroSorteio } from '../../core/entities/gamificacao/numero-sorteio.entity';
import { Gamificacao } from '../../core/entities/gamificacao/gamificacao.entity';
import { Participante } from '../../core/entities/participante/participante.entity';
import { MissaoParticipante } from '../../core/entities/gamificacao/missao-participante.entity';
import { NumeroSorteado } from '../../core/entities/gamificacao/numero-sorteado.entity';
import { CryptoService } from '../../core/modules/crypto/crypto.service';
import { BadRequestException } from '@nestjs/common';
import { ClienteOrganizadores } from '../../core/entities/cliente/cliente-organizadores.entity';
import { Repository } from 'typeorm';
import { EncerrarSorteioDto } from './dto/encerrar-sorteio.dto';
import { I18nContext, I18nService } from 'nestjs-i18n';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

describe('SorteioService', () => {
  let service: SorteioService;
  let sorteioRepository: Repository<NumeroSorteio>;
  let gamificacaoRepository: Repository<Gamificacao>;
  let participanteRepository: Repository<Participante>;
  let missaoParticipanteRepository: Repository<MissaoParticipante>;
  let numeroSorteadoRepository: Repository<NumeroSorteado>;
  let cryptoService: CryptoService;

  const mockSorteioRepository = {
    createQueryBuilder: jest.fn(),
  };

  const mockGamificacaoRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockParticipanteRepository = {
    findOne: jest.fn(),
  };

  const mockMissaoParticipanteRepository = {
    find: jest.fn(),
  };

  const mockNumeroSorteadoRepository = {
    save: jest.fn(),
  };

  const mockCryptoService = {
    descriptografaMaoDupla: jest.fn((val) => val),
  };

  const mockI18nService = {
    t: jest.fn().mockImplementation((key) => key),
  };

  const mockAppI18nService = {
    t: jest.fn().mockImplementation((key) => key),
  };

  const mockOrganizador = {
    id: 'organizador-id',
    clienteId: 'cliente-id',
  } as ClienteOrganizadores;

  const mockGamificacao = {
    id: 'gamificacao-id',
    ativo: true,
    evento: {
      id: 'evento-id',
      clienteId: 'cliente-id',
    },
    tags: [],
  } as unknown as Gamificacao;

  beforeEach(async () => {
    jest.spyOn(I18nContext, 'current').mockReturnValue({
      lang: 'pt',
    } as any);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SorteioService,
        {
          provide: getRepositoryToken(NumeroSorteio),
          useValue: mockSorteioRepository,
        },
        {
          provide: getRepositoryToken(Gamificacao),
          useValue: mockGamificacaoRepository,
        },
        {
          provide: getRepositoryToken(Participante),
          useValue: mockParticipanteRepository,
        },
        {
          provide: getRepositoryToken(MissaoParticipante),
          useValue: mockMissaoParticipanteRepository,
        },
        {
          provide: getRepositoryToken(NumeroSorteado),
          useValue: mockNumeroSorteadoRepository,
        },
        {
          provide: CryptoService,
          useValue: mockCryptoService,
        },
        {
          provide: I18nService,
          useValue: mockI18nService,
        },
        {
          provide: AppI18nService,
          useValue: mockAppI18nService,
        },
      ],
    }).compile();

    service = module.get<SorteioService>(SorteioService);
    sorteioRepository = module.get(getRepositoryToken(NumeroSorteio));
    gamificacaoRepository = module.get(getRepositoryToken(Gamificacao));
    participanteRepository = module.get(getRepositoryToken(Participante));
    missaoParticipanteRepository = module.get(
      getRepositoryToken(MissaoParticipante)
    );
    numeroSorteadoRepository = module.get(getRepositoryToken(NumeroSorteado));
    cryptoService = module.get(CryptoService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('deve ser definido', () => {
    expect(service).toBeDefined();
  });

  describe('obtemDadosSorteio', () => {
    it('deve retornar dados do sorteio', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue(mockGamificacao);
      mockMissaoParticipanteRepository.find.mockResolvedValue([]);

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockImplementation((cb) => {
          if (typeof cb === 'function') {
            cb({
              subQuery: jest.fn().mockReturnThis(),
              select: jest.fn().mockReturnThis(),
              from: jest.fn().mockReturnThis(),
              where: jest.fn().mockReturnThis(),
              andWhere: jest.fn().mockReturnThis(),
              getQuery: jest.fn().mockReturnValue('sql'),
            });
          }
          return mockQueryBuilder;
        }),
        getMany: jest.fn().mockResolvedValue([
          {
            numeroSorteado: [],
            participante: {
              id: 'p1',
              dados: { nome: 'encrypted' },
            },
          },
        ]),
      };
      mockSorteioRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder
      );

      const result = await service.obtemDadosSorteio(
        'gamificacao-id',
        'cliente-id'
      );

      expect(result.data.numerosSorteio).toHaveLength(1);
      expect(result.data.numerosSorteio[0].participante.dados.nome).toBe(
        'encrypted'
      );
      expect(mockCryptoService.descriptografaMaoDupla).toHaveBeenCalledWith(
        'encrypted'
      );
    });

    it('deve lançar BadRequestException se a gamificação não for encontrada', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.obtemDadosSorteio('id', 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se não autorizado', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue({
        ...mockGamificacao,
        evento: { clienteId: 'other' },
      });
      await expect(
        service.obtemDadosSorteio('id', 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('encerrarSorteio', () => {
    const dto: EncerrarSorteioDto = {
      numerosSorteados: [{ numeroId: 'n1', resgatado: true }],
    };

    it('deve encerrar o sorteio com sucesso', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue(mockGamificacao);
      mockNumeroSorteadoRepository.save.mockResolvedValue({});
      mockGamificacaoRepository.save.mockResolvedValue({});

      const result = await service.encerrarSorteio(
        dto,
        'g-id',
        mockOrganizador
      );
      expect(result).toBe('web.SORTEIO.ENCERRADO_SUCESSO');
    });

    it('deve lançar BadRequestException se a gamificação não for encontrada', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.encerrarSorteio(dto, 'g-id', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se já estiver encerrado', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue({
        ...mockGamificacao,
        ativo: false,
      });
      await expect(
        service.encerrarSorteio(dto, 'g-id', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se não autorizado', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue({
        ...mockGamificacao,
        evento: { clienteId: 'other' },
      });
      await expect(
        service.encerrarSorteio(dto, 'g-id', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getParticipanteSorteado', () => {
    it('deve retornar participantes sorteados', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue(mockGamificacao);

      // Mock missions: p1 has all connected missions completed
      const missions = [{ participanteId: 'p1', concluida: true }];
      mockMissaoParticipanteRepository.find.mockResolvedValue(missions);

      mockParticipanteRepository.findOne.mockResolvedValue({
        id: 'p1',
        dados: { nome: 'enc', email: 'enc' },
      });

      const result = await service.getParticipanteSorteado(
        'g-id',
        'cliente-id'
      );

      expect(result).toBeInstanceOf(Array);
      expect(result).toHaveLength(1);
      expect(result[0].nome).toBe('enc');
    });

    it('deve lançar BadRequestException se a gamificação não for encontrada', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.getParticipanteSorteado('g-id', 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se não autorizado', async () => {
      mockGamificacaoRepository.findOne.mockResolvedValue({
        ...mockGamificacao,
        evento: { clienteId: 'other' },
      });
      await expect(
        service.getParticipanteSorteado('g-id', 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });
  });
});
