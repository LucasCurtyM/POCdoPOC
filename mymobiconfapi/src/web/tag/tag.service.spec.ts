import { Test, TestingModule } from '@nestjs/testing';
import { TagService } from './tag.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Tag } from 'src/core/entities/tag/tag.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { DataSource, QueryRunner, Repository } from 'typeorm';
import { BadRequestException } from '@nestjs/common';
import { CriarTagDto } from './dto/criar-tag.dto';
import { AtualizarTagDto } from './dto/atualizar-tag.dto';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { I18nContext, I18nService } from 'nestjs-i18n';
import { AppI18nService } from 'src/core/i18n/app-i18n.service';

describe('TagService', () => {
  let service: TagService;
  let tagRepository: Repository<Tag>;
  let eventoRepository: Repository<Evento>;
  let dataSource: DataSource;

  const mockTagRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    save: jest.fn(),
  };

  const mockEventoRepository = {
    findOne: jest.fn(),
  };

  const mockQueryRunner = {
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    rollbackTransaction: jest.fn(),
    release: jest.fn(),
    manager: {
      save: jest.fn(),
      softDelete: jest.fn(),
    },
  } as unknown as QueryRunner;

  const mockDataSource = {
    createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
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

  const mockEvento = {
    id: 'evento-id',
    clienteId: 'cliente-id',
  } as Evento;

  const mockTag = {
    id: 'tag-id',
    eventoId: 'evento-id',
    evento: mockEvento,
    nome: 'Tag Teste',
  } as Tag;

  beforeEach(async () => {
    jest.spyOn(I18nContext, 'current').mockReturnValue({
      lang: 'pt',
    } as any);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TagService,
        {
          provide: getRepositoryToken(Tag),
          useValue: mockTagRepository,
        },
        {
          provide: getRepositoryToken(Evento),
          useValue: mockEventoRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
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

    service = module.get<TagService>(TagService);
    tagRepository = module.get(getRepositoryToken(Tag));
    eventoRepository = module.get(getRepositoryToken(Evento));
    dataSource = module.get(DataSource);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('deve ser definido', () => {
    expect(service).toBeDefined();
  });

  describe('createTag', () => {
    const createDto: CriarTagDto = {
      eventoId: 'evento-id',
      nome: 'Tag Teste',
      descricao: 'Desc',
      cor: '#FFFFFF',
    };

    it('deve criar a tag com sucesso', async () => {
      mockEventoRepository.findOne.mockResolvedValue(mockEvento);
      mockTagRepository.save.mockResolvedValue(mockTag);

      const result = await service.createTag(createDto, mockOrganizador);

      expect(result).toBe('web.TAG.TAG_CRIADA_SUCESSO');
      expect(mockTagRepository.save).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException se o evento não for encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.createTag(createDto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getAllByEvento', () => {
    it('deve retornar tags', async () => {
      mockEventoRepository.findOne.mockResolvedValue(mockEvento);
      mockTagRepository.find.mockResolvedValue([mockTag]);

      const result = await service.getAllByEvento('evento-id', mockOrganizador);
      expect(result).toHaveLength(1);
    });

    it('deve lançar BadRequestException se o evento não for encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.getAllByEvento('evento-id', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getSingleTag', () => {
    it('deve retornar uma tag', async () => {
      mockTagRepository.findOne.mockResolvedValue(mockTag);

      const result = await service.getSingleTag('tag-id', 'cliente-id');
      expect(result).toBeInstanceOf(Tag);
    });

    it('deve lançar BadRequestException se a tag não for encontrada', async () => {
      mockTagRepository.findOne.mockResolvedValue(null);

      await expect(
        service.getSingleTag('tag-id', 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se não autorizado', async () => {
      mockTagRepository.findOne.mockResolvedValue({
        ...mockTag,
        evento: { clienteId: 'other' },
      });

      await expect(
        service.getSingleTag('tag-id', 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateTag', () => {
    const updateDto: AtualizarTagDto = {
      nome: 'Updated Tag',
      descricao: 'Updated Desc',
    };

    it('deve atualizar a tag com sucesso', async () => {
      mockTagRepository.findOne.mockResolvedValue(mockTag);
      mockTagRepository.save.mockResolvedValue({});

      const result = await service.updateTag(
        'tag-id',
        updateDto,
        mockOrganizador
      );
      expect(result).toBe('web.TAG.TAG_EDITADA_SUCESSO');
    });

    it('deve lançar BadRequestException se a tag não for encontrada', async () => {
      mockTagRepository.findOne.mockResolvedValue(null);

      await expect(
        service.updateTag('tag-id', updateDto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se não autorizado', async () => {
      mockTagRepository.findOne.mockResolvedValue({
        ...mockTag,
        evento: { clienteId: 'other' },
      });

      await expect(
        service.updateTag('tag-id', updateDto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('removeTag', () => {
    it('deve remover a tag com sucesso', async () => {
      mockTagRepository.findOne.mockResolvedValue(mockTag);

      const result = await service.removeTag('tag-id', mockOrganizador);

      expect(result).toBe('web.TAG.REMOVIDO_SUCESSO');
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException se a tag não for encontrada', async () => {
      mockTagRepository.findOne.mockResolvedValue(null);

      await expect(
        service.removeTag('tag-id', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException se não autorizado', async () => {
      mockTagRepository.findOne.mockResolvedValue({
        ...mockTag,
        evento: { clienteId: 'other' },
      });

      await expect(
        service.removeTag('tag-id', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
    });
  });
});
