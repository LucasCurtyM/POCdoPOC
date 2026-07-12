import { Test, TestingModule } from '@nestjs/testing';
import { EventoCacheService } from '../evento/evento-cache.service';
import { PatrocinadoresService } from './patrocinadores.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { EventoPatrocinadores } from 'src/core/entities/evento/evento-patrocinadores.entity';
import { EventoPatrocinadoresImagem } from 'src/core/entities/evento/evento-patrocinadores-imagem.entity';
import { DataSource, QueryRunner, Repository } from 'typeorm';
import { S3Service } from 'src/core/modules/aws_image/aws_image.service';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { BadRequestException } from '@nestjs/common';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { CriarEventoPatrocinadoresDto } from './dto/criar-evento-patrocinadores.dto';
import { UpdateEventoPatrocinadoresDto } from './dto/atualizar-evento-patrocinadores.dto';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import * as path from 'path';

describe('PatrocinadoresService', () => {
  let service: PatrocinadoresService;
  let eventoRepository: Repository<Evento>;
  let eventoPatrocinadoresRepository: Repository<EventoPatrocinadores>;
  let eventoPatrocinadoresImagemRepository: Repository<EventoPatrocinadoresImagem>;
  let dataSource: DataSource;
  let s3Service: S3Service;
  let cryptoService: CryptoService;

  const mockEventoRepository = {
    findOne: jest.fn(),
  };

  const mockEventoPatrocinadoresRepository = {
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(),
    softRemove: jest.fn(),
    remove: jest.fn(),
  };

  const mockEventoPatrocinadoresImagemRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };

  const mockQueryRunner = {
    connect: jest.fn(),
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    rollbackTransaction: jest.fn(),
    release: jest.fn(),
    isTransactionActive: true,
    manager: {
      save: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
      softRemove: jest.fn(),
    },
  } as unknown as QueryRunner;

  const mockDataSource = {
    createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
  };

  const mockS3Service = {
    uploadImage: jest.fn(),
    getPublicUrl: jest.fn(),
    deleteImage: jest.fn(),
  };

  const mockCryptoService = {
    generateRandomUUIID: jest.fn(),
  };

  const mockAppI18nService = {
    t: jest.fn().mockImplementation((key) => key),
  };

  const mockEventoCacheService = {
    invalidarCache: jest.fn(),
  };

  const mockEvento = {
    id: 'evento-id',
    clienteId: 'cliente-id',
  } as Evento;

  const mockPatrocinador = {
    id: 'patrocinador-id',
    eventoId: 'evento-id',
    nome: 'Patrocinador Teste',
    evento: mockEvento,
  } as EventoPatrocinadores;

  const mockOrganizador = {
    id: 'organizador-id',
    clienteId: 'cliente-id',
  } as ClienteOrganizadores;

  beforeEach(async () => {


    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PatrocinadoresService,
        {
          provide: getRepositoryToken(Evento),
          useValue: mockEventoRepository,
        },
        {
          provide: getRepositoryToken(EventoPatrocinadores),
          useValue: mockEventoPatrocinadoresRepository,
        },
        {
          provide: getRepositoryToken(EventoPatrocinadoresImagem),
          useValue: mockEventoPatrocinadoresImagemRepository,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
        {
          provide: S3Service,
          useValue: mockS3Service,
        },
        {
          provide: CryptoService,
          useValue: mockCryptoService,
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

    service = module.get<PatrocinadoresService>(PatrocinadoresService);
    eventoRepository = module.get<Repository<Evento>>(
      getRepositoryToken(Evento)
    );
    eventoPatrocinadoresRepository = module.get<
      Repository<EventoPatrocinadores>
    >(getRepositoryToken(EventoPatrocinadores));
    eventoPatrocinadoresImagemRepository = module.get<
      Repository<EventoPatrocinadoresImagem>
    >(getRepositoryToken(EventoPatrocinadoresImagem));
    dataSource = module.get<DataSource>(DataSource);
    s3Service = module.get<S3Service>(S3Service);
    cryptoService = module.get<CryptoService>(CryptoService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('deve ser definido', () => {
    expect(service).toBeDefined();
  });

  describe('criar', () => {
    const createDto: CriarEventoPatrocinadoresDto = {
      eventoId: 'evento-id',
      nome: 'Patrocinador Teste',
      prioridade: 1,
      url: 'http://test.com',
    };

    it('deve criar um patrocinador com sucesso', async () => {
      mockEventoRepository.findOne.mockResolvedValue(mockEvento);
      mockEventoPatrocinadoresRepository.save.mockResolvedValue(
        mockPatrocinador
      );

      const result = await service.criar(createDto, mockOrganizador);

      expect(result).toBeInstanceOf(EventoPatrocinadores);
      expect(mockEventoPatrocinadoresRepository.save).toHaveBeenCalled();
      expect(mockEventoCacheService.invalidarCache).toHaveBeenCalledWith(mockEvento.id);
    });

    it('deve lançar BadRequestException se o evento não for encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);

      await expect(service.criar(createDto, mockOrganizador)).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve lançar BadRequestException se acessar recurso de outro cliente', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        ...mockEvento,
        clienteId: 'other-cliente-id',
      });

      await expect(service.criar(createDto, mockOrganizador)).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('encontrarPatrocinadoresEvento', () => {
    it('deve retornar patrocinadores de um evento', async () => {
      mockEventoRepository.findOne.mockResolvedValue(mockEvento);
      mockEventoPatrocinadoresRepository.find.mockResolvedValue([
        mockPatrocinador,
      ]);

      const result = await service.encontrarPatrocinadoresEvento(
        'evento-id',
        'cliente-id'
      );

      expect(result).toBeInstanceOf(Array);
      expect(result[0]).toBeInstanceOf(EventoPatrocinadores);
    });

    it('deve lançar BadRequestException se o evento não for encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.encontrarPatrocinadoresEvento('evento-id', 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se acessar recurso de outro cliente', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        ...mockEvento,
        clienteId: 'other-cliente-id',
      });

      await expect(
        service.encontrarPatrocinadoresEvento('evento-id', 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('encontrarPatrocinadoresCliente', () => {
    it('deve retornar patrocinadores paginados de um cliente', async () => {
      const mockQueryBuilder = {
        leftJoin: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(1),
        getRawAndEntities: jest.fn().mockResolvedValue({
          entities: [mockPatrocinador],
          raw: [{ patrocinadorImagemId: 'imagem-id' }],
        }),
      };

      mockEventoPatrocinadoresRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder
      );

      const result = await service.encontrarPatrocinadoresCliente(
        'cliente-id',
        {}
      );

      expect(result.data).toHaveLength(1);
      expect(result.totalItems).toBe(1);
    });
  });

  describe('atualizar', () => {
    const updateDto: UpdateEventoPatrocinadoresDto = {
      eventoId: 'evento-id',
      nome: 'Patrocinador Updated',
    };

    it('deve atualizar um patrocinador com sucesso', async () => {
      mockEventoRepository.findOne.mockResolvedValue(mockEvento);
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue(
        mockPatrocinador
      );
      mockEventoPatrocinadoresRepository.save.mockResolvedValue({
        ...mockPatrocinador,
        ...updateDto,
      });

      const result = await service.atualizar(
        'patrocinador-id',
        updateDto,
        mockOrganizador
      );

      expect(result).toBe('web.PATROCINADORES.EDITADO_SUCESSO');
      expect(mockEventoCacheService.invalidarCache).toHaveBeenCalledWith(mockEvento.id);
    });

    it('deve lançar BadRequestException se o evento não for encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.atualizar('patrocinador-id', updateDto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se o patrocinador não for encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(mockEvento);
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue(null);

      await expect(
        service.atualizar('patrocinador-id', updateDto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se tentar atualizar patrocinador de outro cliente', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        ...mockEvento,
        clienteId: 'outro-cliente',
      });

      await expect(
        service.atualizar('patrocinador-id', updateDto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('obtemPatrocinador', () => {
    it('deve retornar um patrocinador', async () => {
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue(
        mockPatrocinador
      );

      const result = await service.obtemPatrocinador(
        'patrocinador-id',
        'cliente-id'
      );

      expect(result).toBeInstanceOf(EventoPatrocinadores);
    });

    it('deve lançar BadRequestException se o patrocinador não for encontrado', async () => {
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue(null);

      await expect(
        service.obtemPatrocinador('patrocinador-id', 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se tentar acessar patrocinador de outro cliente', async () => {
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue({
        ...mockPatrocinador,
        evento: { clienteId: 'outro-cliente' },
      });

      await expect(
        service.obtemPatrocinador('patrocinador-id', 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('remover', () => {
    it('deve remover um patrocinador com sucesso (com imagem)', async () => {
      // Setup mock return for findOne
      const patrocinadorComImagem = {
        ...mockPatrocinador,
        imagem: { s3Key: 'key-to-delete' } as EventoPatrocinadoresImagem,
      };
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue(
        patrocinadorComImagem
      );

      // Setup S3 delete success
      mockS3Service.deleteImage.mockResolvedValue(true);

      const result = await service.remover('patrocinador-id', mockOrganizador);

      expect(result).toBe('web.PATROCINADORES.EXCLUIDO_SUCESSO');
      expect(mockEventoPatrocinadoresRepository.findOne).toHaveBeenCalled();
      expect(mockS3Service.deleteImage).toHaveBeenCalledWith('key-to-delete');
      expect(mockEventoPatrocinadoresImagemRepository.remove).toHaveBeenCalled();
      expect(mockEventoPatrocinadoresRepository.remove).toHaveBeenCalled();
      expect(mockEventoCacheService.invalidarCache).toHaveBeenCalled();
    });

    it('deve remover um patrocinador com sucesso (sem imagem)', async () => {
      const patrocinadorSemImagem = { ...mockPatrocinador, imagem: null };
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue(
        patrocinadorSemImagem
      );

      const result = await service.remover('patrocinador-id', mockOrganizador);

      expect(result).toBe('web.PATROCINADORES.EXCLUIDO_SUCESSO');
      expect(mockS3Service.deleteImage).not.toHaveBeenCalled();
      expect(
        mockEventoPatrocinadoresImagemRepository.remove
      ).not.toHaveBeenCalled();
      expect(mockEventoPatrocinadoresRepository.remove).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException se o patrocinador não for encontrado', async () => {
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue(null);

      await expect(
        service.remover('patrocinador-id', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se acessar recurso de outro cliente', async () => {
      const patrocinadorOutroCliente = {
        ...mockPatrocinador,
        evento: { clienteId: 'other-id' },
      };
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue(
        patrocinadorOutroCliente
      );

      await expect(
        service.remover('patrocinador-id', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('adicionaImagemPatrocinador', () => {
    const mockFile = {
      mimetype: 'image/jpeg',
      originalname: 'test.jpg',
      size: 1024,
      buffer: Buffer.from('test'),
    } as Express.Multer.File;

    it('deve adicionar uma imagem a um patrocinador', async () => {
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue(
        mockPatrocinador
      );
      mockCryptoService.generateRandomUUIID.mockReturnValue('uuid');
      mockS3Service.uploadImage.mockResolvedValue('s3-key');
      mockS3Service.getPublicUrl.mockReturnValue('https://url.com/img.jpg');
      mockEventoPatrocinadoresImagemRepository.findOne.mockResolvedValue(null);
      mockEventoPatrocinadoresImagemRepository.save.mockResolvedValue({});

      // Mock internal method
      jest
        .spyOn(service, 'removeImagemPatrocinador')
        .mockResolvedValue('web.PATROCINADORES.IMAGEM_REMOVIDA');

      const result = await service.adicionaImagemPatrocinador(
        'patrocinador-id',
        mockFile,
        mockOrganizador
      );

      expect(result).toBe('web.PATROCINADORES.IMAGEM_ATUALIZADA');
      expect(mockS3Service.uploadImage).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException para tipo MIME inválido', async () => {
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue(
        mockPatrocinador
      );
      const invalidFile = {
        ...mockFile,
        mimetype: 'application/pdf',
      } as Express.Multer.File;

      await expect(
        service.adicionaImagemPatrocinador(
          'patrocinador-id',
          invalidFile,
          mockOrganizador
        )
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se o patrocinador não for encontrado', async () => {
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue(null);

      await expect(
        service.adicionaImagemPatrocinador('id', mockFile, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se tentar adicionar imagem de outro cliente', async () => {
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue({
        ...mockPatrocinador,
        evento: { clienteId: 'outro' },
      });

      await expect(
        service.adicionaImagemPatrocinador('id', mockFile, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('removeImagemPatrocinador', () => {
    it('deve remover uma imagem de um patrocinador', async () => {
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue(
        mockPatrocinador
      );
      mockEventoPatrocinadoresImagemRepository.findOne.mockResolvedValue({
        id: 'img-id',
        s3Key: 'key',
      });
      mockS3Service.deleteImage.mockResolvedValue(true);

      const result = await service.removeImagemPatrocinador(
        'patrocinador-id',
        'cliente-id'
      );

      expect(result).toBe('web.PATROCINADORES.IMAGEM_REMOVIDA');
      expect(mockS3Service.deleteImage).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException se o patrocinador não for encontrado', async () => {
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue(null);

      await expect(
        service.removeImagemPatrocinador('id', 'client')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se tentar remover imagem de outro cliente', async () => {
      mockEventoPatrocinadoresRepository.findOne.mockResolvedValue({
        ...mockPatrocinador,
        evento: { clienteId: 'outro' },
      });

      await expect(
        service.removeImagemPatrocinador('id', 'client')
      ).rejects.toThrow(BadRequestException);
    });
  });
});
