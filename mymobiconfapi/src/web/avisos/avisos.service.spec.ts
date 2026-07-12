import { Test, TestingModule } from '@nestjs/testing';
import { AvisosService } from './avisos.service';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Evento } from '../../core/entities/evento/evento.entity';
import { EventoAvisos } from '../../core/entities/evento/evento-avisos.entity';
import { EventoParticipante } from '../../core/entities/evento/evento-participante.entity';
import { FirebaseService } from '../../core/modules/notifications/firebase.service';
import { BadRequestException } from '@nestjs/common';
import { CriarAvisoDto } from './dto/criar-aviso.dto';
import { PaginacaoDto, OrderEnum } from '../../core/utils/paginacao.dto';

describe('AvisosService', () => {
  let service: AvisosService;
  let mockEventoRepository: any;
  let mockEventoAvisoRepository: any;
  let mockEventoParticipanteRepository: any;

  let mockFirebaseService: any;
  let mockAppI18nService: any;

  const mockOrganizador = {
    id: 'organizador123',
    clienteId: 'cliente123',
  };

  beforeEach(async () => {
    mockEventoRepository = {
      findOneBy: jest.fn(),
      findOne: jest.fn(),
    };

    mockEventoAvisoRepository = {
      save: jest.fn(),
      createQueryBuilder: jest.fn(),
      findOne: jest.fn(),
      softDelete: jest.fn(),
    };

    mockEventoParticipanteRepository = {
      createQueryBuilder: jest.fn(),
    };

    mockFirebaseService = {
      enviarNotificacaoParaDispositivos: jest.fn(),
    };

    mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };



    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AvisosService,
        {
          provide: getRepositoryToken(Evento),
          useValue: mockEventoRepository,
        },
        {
          provide: getRepositoryToken(EventoAvisos),
          useValue: mockEventoAvisoRepository,
        },
        {
          provide: getRepositoryToken(EventoParticipante),
          useValue: mockEventoParticipanteRepository,
        },
        {
          provide: FirebaseService,
          useValue: mockFirebaseService,
        },
        {
          provide: AppI18nService,
          useValue: mockAppI18nService,
        },
      ],
    }).compile();

    service = module.get<AvisosService>(AvisosService);
  });

  describe('criar', () => {
    it('deve lançar exceção se o evento não for encontrado', async () => {
      mockEventoRepository.findOneBy.mockResolvedValue(null);

      const dto = new CriarAvisoDto();
      dto.eventoId = 'evento123';
      dto.mensagem = 'Ola mundo';

      await expect(service.criar(dto, mockOrganizador as any)).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve lançar exceção se tentar acessar recursos de outro cliente', async () => {
      mockEventoRepository.findOneBy.mockResolvedValue({
        id: 'evento123',
        clienteId: 'outroCliente',
      });

      const dto = new CriarAvisoDto();
      dto.eventoId = 'evento123';
      dto.mensagem = 'Ola mundo';

      await expect(service.criar(dto, mockOrganizador as any)).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve criar aviso e enviar notificação com sucesso', async () => {
      mockEventoRepository.findOneBy.mockResolvedValue({
        id: 'evento123',
        clienteId: 'cliente123',
        sigla: 'TEST',
      });

      const queryBuilderMock = {
        select: jest.fn().mockReturnThis(),
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([{ token: 'token1' }]),
      };

      mockEventoParticipanteRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );
      mockEventoAvisoRepository.save.mockResolvedValue({});

      const dto = new CriarAvisoDto();
      dto.eventoId = 'evento123';
      dto.mensagem = '<script>alert("xSS")</script>Olá mundo';

      const result = await service.criar(dto, mockOrganizador as any);
      expect(result).toBe('web.AVISOS.CADASTRADO_SUCESSO');
      expect(
        mockFirebaseService.enviarNotificacaoParaDispositivos
      ).toHaveBeenCalledWith(['token1'], 'Aviso TEST!', 'Olá mundo');
      expect(mockEventoAvisoRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          mensagem: 'Olá mundo',
        })
      );
    });
  });

  describe('encontrarAvisosEvento', () => {
    it('deve lançar exceção se o evento não for encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.encontrarAvisosEvento(
          'evento123',
          new PaginacaoDto(),
          'cliente123'
        )
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se acessar evento de outro cliente', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento123',
        clienteId: 'outroCliente',
      });

      await expect(
        service.encontrarAvisosEvento(
          'evento123',
          new PaginacaoDto(),
          'cliente123'
        )
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar avisos paginados', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento123',
        clienteId: 'cliente123',
      });

      const queryBuilderMock = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[{ id: 'aviso1' }], 1]),
      };

      mockEventoAvisoRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const result = await service.encontrarAvisosEvento(
        'evento123',
        { page: 1, limit: 10, search: 'teste', order: OrderEnum.ASC },
        'cliente123'
      );

      expect(result.data).toHaveLength(1);
      expect(result.totalItems).toBe(1);
      expect(queryBuilderMock.andWhere).toHaveBeenCalledWith(
        'evento_aviso.mensagem ILIKE :searchTerm',
        { searchTerm: '%teste%' }
      );
    });
  });

  describe('remover', () => {
    it('deve lançar exceção se o aviso não for encontrado', async () => {
      mockEventoAvisoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.remover('aviso123', mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se o aviso pertencer a outro cliente', async () => {
      mockEventoAvisoRepository.findOne.mockResolvedValue({
        id: 'aviso123',
        evento: { clienteId: 'outroCliente' },
      });

      await expect(
        service.remover('aviso123', mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve remover aviso com sucesso', async () => {
      mockEventoAvisoRepository.findOne.mockResolvedValue({
        id: 'aviso123',
        evento: { clienteId: 'cliente123' },
      });
      mockEventoAvisoRepository.save.mockResolvedValue({});
      mockEventoAvisoRepository.softDelete.mockResolvedValue({});

      const result = await service.remover('aviso123', mockOrganizador as any);
      expect(result).toBe('web.AVISOS.REMOVIDO_SUCESSO');
      expect(mockEventoAvisoRepository.save).toHaveBeenCalled();
      expect(mockEventoAvisoRepository.softDelete).toHaveBeenCalledWith(
        'aviso123'
      );
    });
  });
});
