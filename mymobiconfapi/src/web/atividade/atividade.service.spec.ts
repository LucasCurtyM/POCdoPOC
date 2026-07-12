import { Test, TestingModule } from '@nestjs/testing';
import { EventoCacheService } from '../evento/evento-cache.service';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { AtividadeService } from './atividade.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { Evento } from '../../core/entities/evento/evento.entity';
import { AtividadeCategorias } from '../../core/entities/atividade/atividade-categorias.entity';
import { Tag } from '../../core/entities/tag/tag.entity';
import { EnderecoEventoLugares } from '../../core/entities/endereco/endereco-evento-lugares.entity';
import { AtividadeConfiguracoes } from '../../core/entities/atividade/atividade-configuracoes';
import { DataSource } from 'typeorm';
import { BadRequestException } from '@nestjs/common';
import { CriarAtividadeDto } from './dto/criar-atividade.dto';
import { AtualizarAtividadeDto } from './dto/atualizar-atividade.dto';
import { OrderEnum } from 'src/core/utils/paginacao.dto';

describe('AtividadeService', () => {
  let service: AtividadeService;
  let mockAtividadeRepository: any;
  let mockEventoRepository: any;
  let mockAtividadeCategoriasRepository: any;
  let mockTagRepository: any;
  let mockEnderecoEventoLugaresRepository: any;
  let mockAtividadeConfiguracoesRepository: any;
  let mockDataSource: any;
  let mockQueryRunner: any;
  let mockAppI18nService: any;
  let mockEventoCacheService: any;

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
        softDelete: jest.fn(),
      },
    };

    mockAtividadeRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
      createQueryBuilder: jest.fn(),
      create: jest.fn(),
    };

    mockEventoRepository = {
      findOne: jest.fn(),
      findOneBy: jest.fn(),
    };

    mockAtividadeCategoriasRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
    };

    mockTagRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
    };

    mockEnderecoEventoLugaresRepository = {
      findOne: jest.fn(),
      findOneBy: jest.fn(),
    };

    mockAtividadeConfiguracoesRepository = {
      findOneBy: jest.fn(),
    };

    mockDataSource = {
      createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
    };

    mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };

    mockEventoCacheService = {
      invalidarCache: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AtividadeService,
        {
          provide: getRepositoryToken(Atividade),
          useValue: mockAtividadeRepository,
        },
        {
          provide: getRepositoryToken(Evento),
          useValue: mockEventoRepository,
        },
        {
          provide: getRepositoryToken(AtividadeCategorias),
          useValue: mockAtividadeCategoriasRepository,
        },
        {
          provide: getRepositoryToken(Tag),
          useValue: mockTagRepository,
        },
        {
          provide: getRepositoryToken(EnderecoEventoLugares),
          useValue: mockEnderecoEventoLugaresRepository,
        },
        {
          provide: getRepositoryToken(AtividadeConfiguracoes),
          useValue: mockAtividadeConfiguracoesRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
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

    service = module.get<AtividadeService>(AtividadeService);


  });

  describe('createAtividade', () => {
    it('deve lançar exceção se a data fim for menor ou igual a data início', async () => {
      const dto = new CriarAtividadeDto();
      dto.dataInicio = '2024-03-20T10:00:00Z';
      dto.dataFim = '2024-03-20T09:00:00Z';

      await expect(
        service.createAtividade(dto, mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se o evento não for encontrado', async () => {
      const dto = new CriarAtividadeDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-21';
      dto.eventoId = 'evento123';

      mockEventoRepository.findOneBy.mockResolvedValue(null);
      mockEnderecoEventoLugaresRepository.findOneBy.mockResolvedValue({
        id: 'lugar1',
      });

      await expect(
        service.createAtividade(dto, mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se tentar acessar recursos de outro cliente', async () => {
      const dto = new CriarAtividadeDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-21';
      dto.eventoId = 'evento123';
      dto.lugarId = 'lugar123';

      mockEventoRepository.findOneBy.mockResolvedValue({
        id: 'evento123',
        clienteId: 'outroCliente',
      });
      mockEnderecoEventoLugaresRepository.findOneBy.mockResolvedValue({
        id: 'lugar123',
      });

      await expect(
        service.createAtividade(dto, mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se o lugar não for encontrado', async () => {
      const dto = new CriarAtividadeDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-21';
      dto.eventoId = 'evento123';
      dto.lugarId = 'lugar123';

      mockEventoRepository.findOneBy.mockResolvedValue({
        id: 'evento123',
        clienteId: 'cliente123',
      });
      mockEnderecoEventoLugaresRepository.findOneBy.mockResolvedValue(null);

      await expect(
        service.createAtividade(dto, mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve criar atividade com sucesso sem tags', async () => {
      const dto = new CriarAtividadeDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-21';
      dto.eventoId = 'evento123';
      dto.categoriaId = 'categoria123';
      dto.lugarId = 'lugar123';

      mockEventoRepository.findOneBy.mockResolvedValue({
        id: 'evento123',
        clienteId: 'cliente123',
      });
      mockEnderecoEventoLugaresRepository.findOneBy.mockResolvedValue({
        id: 'lugar123',
      });
      mockQueryRunner.manager.save.mockResolvedValue({ id: 'atividade123' });

      const result = await service.createAtividade(dto, mockOrganizador as any);
      expect(result).toBe('web.ATIVIDADE.CRIADA_COM_SUCESSO');
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockEventoCacheService.invalidarCache).toHaveBeenCalledWith(dto.eventoId);
    });

    it('deve criar atividade com sucesso com tags', async () => {
      const dto = new CriarAtividadeDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-21';
      dto.eventoId = 'evento123';
      dto.categoriaId = 'categoria123';
      dto.lugarId = 'lugar123';
      dto.tagIds = ['tag1', 'tag2'];

      mockEventoRepository.findOneBy.mockResolvedValue({
        id: 'evento123',
        clienteId: 'cliente123',
      });
      mockEnderecoEventoLugaresRepository.findOneBy.mockResolvedValue({
        id: 'lugar123',
      });
      mockTagRepository.find.mockResolvedValue([
        { id: 'tag1' },
        { id: 'tag2' },
      ]);
      mockQueryRunner.manager.save.mockResolvedValue({ id: 'atividade123' });

      const result = await service.createAtividade(dto, mockOrganizador as any);
      expect(result).toBe('web.ATIVIDADE.CRIADA_COM_SUCESSO');
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });

    it('deve lançar exceção se tags não forem encontradas', async () => {
      const dto = new CriarAtividadeDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-21';
      dto.eventoId = 'evento123';
      dto.categoriaId = 'categoria123';
      dto.lugarId = 'lugar123';
      dto.tagIds = ['tag1', 'tag2'];

      mockEventoRepository.findOneBy.mockResolvedValue({
        id: 'evento123',
        clienteId: 'cliente123',
      });
      mockEnderecoEventoLugaresRepository.findOneBy.mockResolvedValue({
        id: 'lugar123',
      });
      mockTagRepository.find.mockResolvedValue([{ id: 'tag1' }]); // Apenas uma tag encontrada

      await expect(
        service.createAtividade(dto, mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('obtemAtividadesEvento', () => {
    it('deve lançar exceção se o evento não for encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.obtemAtividadesEvento(
          'evento123',
          { eventoId: 'evento123' },
          mockOrganizador as any
        )
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se tentar acessar recursos de outro cliente', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento123',
        clienteId: 'outroCliente',
      });

      await expect(
        service.obtemAtividadesEvento(
          'evento123',
          { eventoId: 'evento123' },
          mockOrganizador as any
        )
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar lista paginada de atividades do evento', async () => {
      const queryBuilderMock = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest
          .fn()
          .mockResolvedValue([[{ id: 'atividade1' }], 1]),
      };

      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento123',
        clienteId: 'cliente123',
      });
      mockAtividadeRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const result = await service.obtemAtividadesEvento(
        'evento123',
        { page: 1, limit: 10, eventoId: 'evento123' },
        mockOrganizador as any
      );
      expect(result).toBeDefined();
      expect(result.data.length).toBe(1);
      expect(result.totalItems).toBe(1);
    });

    it('deve filtrar por search, tags e dias', async () => {
      const queryBuilderMock = {
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest
          .fn()
          .mockResolvedValue([[{ id: 'atividade1' }], 1]),
      };

      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento123',
        clienteId: 'cliente123',
      });
      mockAtividadeRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const dto = {
        page: 1,
        limit: 10,
        search: 'atividade',
        tags: ['tag1'],
        dias: ['2024-03-20'],
        order: OrderEnum.ASC,
        eventoId: 'evento123',
      };

      await service.obtemAtividadesEvento(
        'evento123',
        dto,
        mockOrganizador as any
      );

      expect(queryBuilderMock.andWhere).toHaveBeenCalledWith(
        'atividade.nome ILIKE :search',
        { search: '%atividade%' }
      );
      expect(queryBuilderMock.andWhere).toHaveBeenCalledWith(
        'tag.id IN (:...tags)',
        { tags: ['tag1'] }
      );
      expect(queryBuilderMock.andWhere).toHaveBeenCalledWith(
        'DATE(atividade.dataInicio) IN (:...dias)',
        { dias: ['2024-03-20'] }
      );
    });
  });

  describe('findOneById', () => {
    it('deve lançar exceção se a atividade não for encontrada', async () => {
      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };

      mockAtividadeRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      await expect(
        service.findOneById('atividade123', mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se tentar acessar recursos de outro cliente', async () => {
      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          id: 'atividade123',
          evento: { clienteId: 'outroCliente' },
        }),
      };

      mockAtividadeRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      await expect(
        service.findOneById('atividade123', mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar uma atividade específica', async () => {
      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          id: 'atividade123',
          evento: { clienteId: 'cliente123' },
        }),
      };

      mockAtividadeRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      const result = await service.findOneById(
        'atividade123',
        mockOrganizador as any
      );
      expect(result).toBeDefined();
      expect(result.id).toBe('atividade123');
    });
  });

  describe('findAllCategorias', () => {
    it('deve retornar lista de categorias', async () => {
      const categoriasMock = [{ id: 'categoria1' }, { id: 'categoria2' }];

      mockAtividadeCategoriasRepository.find.mockResolvedValue(categoriasMock);

      const result = await service.findAllCategorias();
      expect(result).toEqual(categoriasMock);
    });
  });

  describe('updateAtividade', () => {
    it('deve lançar exceção se a data fim for menor ou igual a data início', async () => {
      const dto = new AtualizarAtividadeDto();
      dto.dataInicio = '2024-03-20T10:00:00Z';
      dto.dataFim = '2024-03-20T09:00:00Z';

      await expect(
        service.updateAtividade('atividade123', dto, mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se a atividade não existir', async () => {
      const dto = new AtualizarAtividadeDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-21';

      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };

      mockAtividadeRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      await expect(
        service.updateAtividade('atividade123', dto, mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve atualizar atividade com sucesso', async () => {
      const dto = new AtualizarAtividadeDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-21';
      dto.eventoId = 'evento123';
      dto.categoriaId = 'categoria123';
      dto.lugarId = 'lugar123';
      dto.configuracoes = { checkin: true, perguntar: true };

      const atividadeMock = {
        id: 'atividade123',
        evento: { clienteId: 'cliente123' },
        eventoId: 'evento123',
        lugarId: 'lugar123',
      };
      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(atividadeMock),
      };

      mockAtividadeRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );
      // Mesmos IDs, então não busca evento nem lugar
      mockQueryRunner.manager.save.mockResolvedValue({ id: 'atividade123' });
      mockAtividadeConfiguracoesRepository.findOneBy.mockResolvedValue(null);

      const result = await service.updateAtividade(
        'atividade123',
        dto,
        mockOrganizador as any
      );
      expect(result).toBe('web.ATIVIDADE.ATUALIZADA_COM_SUCESSO');
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockEventoCacheService.invalidarCache).toHaveBeenCalled();
    });

    it('deve validar evento e lugar se alterados', async () => {
      const dto = new AtualizarAtividadeDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-21';
      dto.eventoId = 'novoEvento';
      dto.lugarId = 'novoLugar';

      const atividadeMock = {
        id: 'atividade123',
        evento: { clienteId: 'cliente123' },
        eventoId: 'evento123',
        lugarId: 'lugar123',
      };
      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(atividadeMock),
      };

      mockAtividadeRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      mockEventoRepository.findOneBy.mockResolvedValue({
        id: 'novoEvento',
        clienteId: 'cliente123',
      });
      mockEnderecoEventoLugaresRepository.findOneBy.mockResolvedValue({
        id: 'novoLugar',
      });

      mockQueryRunner.manager.save.mockResolvedValue({ id: 'atividade123' });

      const result = await service.updateAtividade(
        'atividade123',
        dto,
        mockOrganizador as any
      );
      expect(result).toBe('web.ATIVIDADE.ATUALIZADA_COM_SUCESSO');
      expect(mockEventoRepository.findOneBy).toHaveBeenCalled();
      expect(mockEnderecoEventoLugaresRepository.findOneBy).toHaveBeenCalled();
    });

    it('deve atualizar tags se fornecidas', async () => {
      const dto = new AtualizarAtividadeDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-21';
      dto.tagIds = ['tag1'];

      const atividadeMock = {
        id: 'atividade123',
        evento: { clienteId: 'cliente123' },
        eventoId: 'evento123',
        lugarId: 'lugar123',
      };
      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(atividadeMock),
      };

      mockAtividadeRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      mockTagRepository.find.mockResolvedValue([{ id: 'tag1' }]);
      mockQueryRunner.manager.save.mockResolvedValue({ id: 'atividade123' });

      const result = await service.updateAtividade(
        'atividade123',
        dto,
        mockOrganizador as any
      );
      expect(result).toBe('web.ATIVIDADE.ATUALIZADA_COM_SUCESSO');
    });

    it('deve lançar exceção se tags não forem válidas', async () => {
      const dto = new AtualizarAtividadeDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-21';
      dto.tagIds = ['tag1', 'tag2'];

      const atividadeMock = {
        id: 'atividade123',
        evento: { clienteId: 'cliente123' },
        eventoId: 'evento123',
        lugarId: 'lugar123',
      };
      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(atividadeMock),
      };

      mockAtividadeRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      mockTagRepository.find.mockResolvedValue([{ id: 'tag1' }]); // tag2 missing

      await expect(
        service.updateAtividade('atividade123', dto, mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('removeAtividade', () => {
    it('deve lançar exceção se a atividade não for encontrada', async () => {
      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };

      mockAtividadeRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );

      await expect(
        service.removeAtividade('atividade123', mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve remover atividade com sucesso', async () => {
      const atividadeMock = {
        id: 'atividade123',
        evento: { clienteId: 'cliente123' },
      };
      const queryBuilderMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        innerJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(atividadeMock),
      };

      mockAtividadeRepository.createQueryBuilder.mockReturnValue(
        queryBuilderMock
      );
      mockQueryRunner.manager.save.mockResolvedValue(atividadeMock);
      mockQueryRunner.manager.softDelete.mockResolvedValue({});

      const result = await service.removeAtividade(
        'atividade123',
        mockOrganizador as any
      );
      expect(result).toBe('web.ATIVIDADE.REMOVIDO_SUCESSO');
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockEventoCacheService.invalidarCache).toHaveBeenCalled();
    });
  });
});
