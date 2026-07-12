import { Test, TestingModule } from '@nestjs/testing';
import { DuvidaService } from './duvida.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Duvida } from '../../core/entities/duvida/duvida.entity';
import { Evento } from '../../core/entities/evento/evento.entity';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { CryptoService } from '../../core/modules/crypto/crypto.service';
import { BadRequestException } from '@nestjs/common';
import { GetDuvidasQueryParamsDTO } from './dto/duvida-query-dto';
import { OrderEnum } from '../../core/utils/paginacao.dto';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

describe('DuvidaService', () => {
  let service: DuvidaService;
  let mockDuvidaRepository: any;
  let mockEventoRepository: any;
  let mockAtividadeRepository: any;
  let mockCryptoService: any;
  let mockI18nService: any;

  const mockOrganizador = {
    id: 'organizador123',
    clienteId: 'cliente123',
  };

  beforeEach(async () => {
    mockDuvidaRepository = {
      createQueryBuilder: jest.fn(),
      findOne: jest.fn(),
      delete: jest.fn(),
      save: jest.fn(),
    };

    mockEventoRepository = {
      findOne: jest.fn(),
    };

    mockAtividadeRepository = {
      findOne: jest.fn(),
    };

    mockCryptoService = {
      descriptografaMaoDupla: jest.fn(),
    };

    mockI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };

    const mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };



    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DuvidaService,
        {
          provide: getRepositoryToken(Duvida),
          useValue: mockDuvidaRepository,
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
          provide: CryptoService,
          useValue: mockCryptoService,
        },
        {
          provide: AppI18nService,
          useValue: mockAppI18nService,
        },
      ],
    }).compile();

    service = module.get<DuvidaService>(DuvidaService);
  });

  describe('findAllDuvidas', () => {
    it('deve lançar exceção se nem atividadeId nem eventoId forem informados', async () => {
      await expect(
        service.findAllDuvidas({}, mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se atividade pertencer a outro cliente', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue({
        id: 'atividade1',
        evento: { clienteId: 'outroCliente' },
      });

      await expect(
        service.findAllDuvidas(
          { atividadeId: 'atividade1' },
          mockOrganizador as any
        )
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se evento pertencer a outro cliente', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'outroCliente',
      });

      await expect(
        service.findAllDuvidas({ eventoId: 'evento1' }, mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar dúvidas paginadas por evento', async () => {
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
        getManyAndCount: jest.fn().mockResolvedValue([
          [
            {
              id: 'duvida1',
              participante: { dados: { nome: 'encrypted' } },
            },
          ],
          1,
        ]),
      };

      mockDuvidaRepository.createQueryBuilder.mockReturnValue(queryBuilderMock);
      mockCryptoService.descriptografaMaoDupla.mockReturnValue('Nome Real');

      const result = await service.findAllDuvidas(
        {
          eventoId: 'evento1',
          page: 1,
          limit: 10,
          order: OrderEnum.ASC,
          search: 'teste',
        },
        mockOrganizador as any
      );

      expect(result.data).toHaveLength(1);
      expect(result.data[0].participante.dados.nome).toBe('Nome Real');
      expect(queryBuilderMock.andWhere).toHaveBeenCalledWith(
        'atividade.eventoId = :eventoId',
        { eventoId: 'evento1' }
      );
    });
  });

  describe('findOneById', () => {
    it('deve lançar exceção se dúvida não encontrada', async () => {
      mockDuvidaRepository.findOne.mockResolvedValue(null);

      await expect(
        service.findOneById('duvida1', mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se dúvida for de outro cliente', async () => {
      mockDuvidaRepository.findOne.mockResolvedValue({
        id: 'duvida1',
        atividade: { evento: { clienteId: 'outroCliente' } },
      });

      await expect(
        service.findOneById('duvida1', mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar a dúvida', async () => {
      mockDuvidaRepository.findOne.mockResolvedValue({
        id: 'duvida1',
        atividade: { evento: { clienteId: 'cliente123' } },
      });

      const result = await service.findOneById(
        'duvida1',
        mockOrganizador as any
      );
      expect(result.id).toBe('duvida1');
    });
  });

  describe('removeDuvida', () => {
    it('deve remover dúvida com sucesso', async () => {
      mockDuvidaRepository.findOne.mockResolvedValue({
        id: 'duvida1',
        atividade: { evento: { clienteId: 'cliente123' } },
      });
      mockDuvidaRepository.delete.mockResolvedValue({});

      const result = await service.removeDuvida(
        'duvida1',
        mockOrganizador as any
      );
      expect(result).toBe('web.DUVIDA.REMOVIDA_SUCESSO');
      expect(mockDuvidaRepository.delete).toHaveBeenCalledWith('duvida1');
    });
  });

  describe('alternarStatusDuvida', () => {
    it('deve alternar status para lida', async () => {
      mockDuvidaRepository.findOne.mockResolvedValue({
        id: 'duvida1',
        atividade: { evento: { clienteId: 'cliente123' } },
        lida: false,
      });
      mockDuvidaRepository.save.mockResolvedValue({});

      const result = await service.alternarStatusDuvida(
        'duvida1',
        mockOrganizador as any
      );
      expect(result).toBe('web.DUVIDA.STATUS_ALTERADO');
      expect(mockDuvidaRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ lida: true })
      );
    });

    it('deve alternar status para não lida', async () => {
      mockDuvidaRepository.findOne.mockResolvedValue({
        id: 'duvida1',
        atividade: { evento: { clienteId: 'cliente123' } },
        lida: true,
      });
      mockDuvidaRepository.save.mockResolvedValue({});

      const result = await service.alternarStatusDuvida(
        'duvida1',
        mockOrganizador as any
      );
      expect(result).toBe('web.DUVIDA.STATUS_ALTERADO');
      expect(mockDuvidaRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ lida: false })
      );
    });
  });
});
