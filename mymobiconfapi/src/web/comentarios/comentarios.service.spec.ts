import { Test, TestingModule } from '@nestjs/testing';
import { ComentariosService } from './comentarios.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Evento } from '../../core/entities/evento/evento.entity';
import { EventoComentarios } from '../../core/entities/evento/evento-comentarios.entity';
import { DataSource } from 'typeorm';
import { BadRequestException } from '@nestjs/common';
import { PaginacaoDto, OrderEnum } from '../../core/utils/paginacao.dto';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

describe('ComentariosService', () => {
  let service: ComentariosService;
  let mockEventoRepository: any;
  let mockEventoComentariosRepository: any;
  let mockDataSource: any;
  let mockQueryRunner: any;
  let mockI18nService: any;

  const mockOrganizador = {
    id: 'organizador123',
    clienteId: 'cliente123',
  };

  beforeEach(async () => {
    mockQueryRunner = {
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: {
        save: jest.fn(),
      },
    };

    mockEventoRepository = {
      findOne: jest.fn(),
    };

    mockEventoComentariosRepository = {
      createQueryBuilder: jest.fn(),
    };

    mockDataSource = {
      createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
      query: jest.fn(),
    };

  const mockAppI18nService = {
    t: jest.fn().mockImplementation((key) => key),
  };



    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ComentariosService,
        {
          provide: getRepositoryToken(Evento),
          useValue: mockEventoRepository,
        },
        {
          provide: getRepositoryToken(EventoComentarios),
          useValue: mockEventoComentariosRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: AppI18nService,
          useValue: mockAppI18nService,
        },
      ],
    }).compile();

    service = module.get<ComentariosService>(ComentariosService);
  });

  describe('encontrarComentariosEvento', () => {
    it('deve lançar exceção se evento não encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.encontrarComentariosEvento(
          'evento123',
          new PaginacaoDto(),
          'cliente123'
        )
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se cliente inválido', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento123',
        clienteId: 'outroCliente',
      });

      await expect(
        service.encontrarComentariosEvento(
          'evento123',
          new PaginacaoDto(),
          'cliente123'
        )
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar comentários paginados', async () => {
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
        getManyAndCount: jest
          .fn()
          .mockResolvedValue([[{ id: 'comentario1' }], 1]),
      };

      mockEventoComentariosRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const result = await service.encontrarComentariosEvento(
        'evento123',
        { page: 1, limit: 10, search: 'teste', order: OrderEnum.ASC },
        'cliente123'
      );

      expect(result.data).toHaveLength(1);
      expect(result.totalItems).toBe(1);
      expect(queryBuilderMock.andWhere).toHaveBeenCalledWith(
        'evento_comentarios.mensagem ILIKE :searchTerm',
        { searchTerm: '%teste%' }
      );
    });
  });

  describe('encontrarTodosComentariosEvento', () => {
    it('deve lançar exceção se evento não encontrado', async () => {
      mockDataSource.query.mockResolvedValueOnce([]);

      await expect(
        service.encontrarTodosComentariosEvento('evento123', 'cliente123')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se cliente inválido', async () => {
      mockDataSource.query.mockResolvedValueOnce([
        { clienteId: 'outroCliente' },
      ]);

      await expect(
        service.encontrarTodosComentariosEvento('evento123', 'cliente123')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar comentários filtrados', async () => {
      mockDataSource.query
        .mockResolvedValueOnce([{ clienteId: 'cliente123' }])
        .mockResolvedValueOnce([
          { id: 'comentario1', mensagem: 'teste', createdAt: new Date() },
        ]);

      const keywords = ['teste'];
      const startDate = new Date();
      const endDate = new Date();

      const result = await service.encontrarTodosComentariosEvento(
        'evento123',
        'cliente123',
        keywords,
        startDate,
        endDate
      );

      expect(result).toHaveLength(1);
      expect(mockDataSource.query).toHaveBeenCalledTimes(2);
    });
  });

  describe('remover', () => {
    it('deve lançar exceção se comentário não encontrado ou não pertence ao cliente', async () => {
      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };

      mockEventoComentariosRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      await expect(
        service.remover('comentario123', mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve remover comentário com sucesso', async () => {
      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ id: 'comentario123' }),
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({}),
        softDelete: jest.fn().mockReturnThis(),
      };

      mockEventoComentariosRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const result = await service.remover(
        'comentario123',
        mockOrganizador as any
      );

      expect(result).toBe('web.COMENTARIOS.EXCLUIDO_SUCESSO');
      expect(queryBuilderMock.softDelete).toHaveBeenCalled();
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });
  });
});
