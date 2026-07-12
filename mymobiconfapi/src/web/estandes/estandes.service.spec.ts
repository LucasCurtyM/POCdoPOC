import { Test, TestingModule } from '@nestjs/testing';
import { EstandesService } from './estandes.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { EventoEstandes } from 'src/core/entities/evento/evento-estandes.entity';
import { EventoEstandesImagem } from 'src/core/entities/evento/evento-estandes-imagem.entity';
import { EventoEstandesDatas } from 'src/core/entities/evento/evento-estandes-datas.entity';
import { DataSource, QueryRunner } from 'typeorm';
import { S3Service } from 'src/core/modules/aws_image/aws_image.service';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { AppI18nService } from 'src/core/i18n/app-i18n.service';
import { EventoCacheService } from '../evento/evento-cache.service';
import { BadRequestException } from '@nestjs/common';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { EventEmitter } from 'events';

// ─── Mock: qrcode ────────────────────────────────────────────────────────────
jest.mock('qrcode', () => ({
  toBuffer: jest.fn().mockResolvedValue(Buffer.from('fake-qr-png')),
}));

// ─── Mock: pdfkit ────────────────────────────────────────────────────────────
jest.mock('pdfkit', () => {
  return jest.fn().mockImplementation(() => {
    const emitter = new EventEmitter();
    // Usa objeto intermediário para permitir auto-referência nos métodos
    const fakeDoc: Record<string, any> = {};

    Object.assign(fakeDoc, {
      on: (evt: string, cb: (...args: any[]) => void) => {
        emitter.on(evt, cb);
        return fakeDoc;
      },
      page: { width: 595.28, height: 841.89 },
      rect: jest.fn().mockImplementation(() => ({
        fill: jest.fn().mockReturnValue(fakeDoc),
      })),
      image: jest.fn().mockReturnValue(fakeDoc),
      fontSize: jest.fn().mockReturnValue(fakeDoc),
      fillColor: jest.fn().mockReturnValue(fakeDoc),
      text: jest.fn().mockReturnValue(fakeDoc),
      registerFont: jest.fn().mockReturnValue(fakeDoc),
      font: jest.fn().mockReturnValue(fakeDoc),
      widthOfString: jest.fn().mockReturnValue(100),
      heightOfString: jest.fn().mockReturnValue(30),
      save: jest.fn().mockImplementation(() => fakeDoc),
      translate: jest.fn().mockImplementation(() => fakeDoc),
      scale: jest.fn().mockImplementation(() => fakeDoc),
      restore: jest.fn().mockImplementation(() => fakeDoc),
      end: jest.fn().mockImplementation(() => {
        emitter.emit('data', Buffer.from('fake-pdf-chunk'));
        emitter.emit('end');
      }),
    });

    return fakeDoc;
  });
});

describe('EstandesService', () => {
  let service: EstandesService;

  const mockEventoRepository = { findOne: jest.fn() };
  const mockEstandesRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
    softRemove: jest.fn(),
    createQueryBuilder: jest.fn(),
  };
  const mockEstandesImagemRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };
  const mockEstandesDatasRepository = {
    create: jest.fn(),
  };
  const mockQueryRunner = {
    connect: jest.fn(),
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    rollbackTransaction: jest.fn(),
    release: jest.fn(),
    manager: {
      findOne: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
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
  const mockCryptoService = { generateRandomUUIID: jest.fn() };
  const mockAppI18nService = {
    t: jest.fn().mockImplementation((key: string) => key),
  };
  const mockEventoCacheService = { invalidarCache: jest.fn() };

  const mockOrganizador = {
    id: 'org-1',
    clienteId: 'cliente-1',
  } as ClienteOrganizadores;
  const mockEvento = { id: 'evento-1', clienteId: 'cliente-1' } as Evento;
  const mockEstande: Partial<EventoEstandes> = {
    id: 'estande-1',
    nome: 'Estande Teste',
    descricao: 'Descrição',
    eventoId: 'evento-1',
    evento: mockEvento as Evento,
    datas: [
      {
        data: '2024-03-01',
      } as any,
    ],
    imagem: null,
    deletedAt: null,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EstandesService,
        { provide: getRepositoryToken(Evento), useValue: mockEventoRepository },
        {
          provide: getRepositoryToken(EventoEstandes),
          useValue: mockEstandesRepository,
        },
        {
          provide: getRepositoryToken(EventoEstandesImagem),
          useValue: mockEstandesImagemRepository,
        },
        {
          provide: getRepositoryToken(EventoEstandesDatas),
          useValue: mockEstandesDatasRepository,
        },
        { provide: DataSource, useValue: mockDataSource },
        { provide: S3Service, useValue: mockS3Service },
        { provide: CryptoService, useValue: mockCryptoService },
        { provide: AppI18nService, useValue: mockAppI18nService },
        { provide: EventoCacheService, useValue: mockEventoCacheService },
      ],
    }).compile();

    service = module.get<EstandesService>(EstandesService);
  });

  afterEach(() => jest.clearAllMocks());

  it('deve ser definido', () => {
    expect(service).toBeDefined();
  });

  // ────────────────────────────────────────────────────────────────────────
  // criar
  // ────────────────────────────────────────────────────────────────────────
  describe('criar', () => {
    const dto = {
      eventoId: 'evento-1',
      nome: 'Estande A',
      descricao: 'Desc',
      datas: ['2024-03-01', '2024-03-02'],
    };

    it('deve criar um estande com sucesso', async () => {
      mockEventoRepository.findOne.mockResolvedValue(mockEvento);
      mockEstandesRepository.create.mockReturnValue(mockEstande);
      mockEstandesRepository.save.mockResolvedValue(mockEstande);

      const result = await service.criar(dto as any, mockOrganizador);

      expect(mockEstandesRepository.save).toHaveBeenCalled();
      expect(mockEventoCacheService.invalidarCache).toHaveBeenCalledWith(
        mockEvento.id
      );
      expect(result).toBeInstanceOf(EventoEstandes);
    });

    it('deve lançar BadRequestException se o evento não for encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);

      await expect(service.criar(dto as any, mockOrganizador)).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve lançar BadRequestException se o cliente não tiver acesso ao evento', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        ...mockEvento,
        clienteId: 'outro-cliente',
      });

      await expect(service.criar(dto as any, mockOrganizador)).rejects.toThrow(
        BadRequestException
      );
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // encontrarEstandesEvento
  // ────────────────────────────────────────────────────────────────────────
  describe('encontrarEstandesEvento', () => {
    it('deve retornar a lista paginada de estandes do evento', async () => {
      mockEventoRepository.findOne.mockResolvedValue(mockEvento);

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValue(1),
        getMany: jest.fn().mockResolvedValue([mockEstande]),
      };

      mockEstandesRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.encontrarEstandesEvento(
        'evento-1',
        'cliente-1',
        { page: 1, limit: 10 } as any
      );

      expect(result.data).toBeInstanceOf(Array);
      expect(result.data[0]).toBeInstanceOf(EventoEstandes);
      expect(result.totalItems).toBe(1);
      expect(result.totalPages).toBe(1);
    });

    it('deve lançar BadRequestException se o evento não for encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.encontrarEstandesEvento('evento-1', 'cliente-1', {} as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se o cliente não tiver acesso', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        ...mockEvento,
        clienteId: 'outro',
      });

      await expect(
        service.encontrarEstandesEvento('evento-1', 'cliente-1', {} as any)
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // atualizar
  // ────────────────────────────────────────────────────────────────────────
  describe('atualizar', () => {
    it('deve atualizar um estande com sucesso', async () => {
      (mockQueryRunner.manager.findOne as jest.Mock).mockResolvedValue(
        mockEstande
      );
      (mockQueryRunner.manager.save as jest.Mock).mockResolvedValue(
        mockEstande
      );

      const result = await service.atualizar(
        'estande-1',
        { nome: 'Novo Nome' } as any,
        mockOrganizador
      );

      expect(result).toBe('web.ESTANDES.EDITADO_SUCESSO');
      expect(mockEventoCacheService.invalidarCache).toHaveBeenCalledWith(
        mockEvento.id
      );
    });

    it('deve lançar BadRequestException se o estande não for encontrado', async () => {
      (mockQueryRunner.manager.findOne as jest.Mock).mockResolvedValue(null);

      await expect(
        service.atualizar('id-invalido', {} as any, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se o cliente não tiver acesso', async () => {
      (mockQueryRunner.manager.findOne as jest.Mock).mockResolvedValue({
        ...mockEstande,
        evento: { clienteId: 'outro-cliente' },
      });

      await expect(
        service.atualizar('estande-1', {} as any, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // obtemEstande
  // ────────────────────────────────────────────────────────────────────────
  describe('obtemEstande', () => {
    it('deve retornar um estande pelo id', async () => {
      mockEstandesRepository.findOne.mockResolvedValue(mockEstande);

      const result = await service.obtemEstande('estande-1', 'cliente-1');

      expect(result).toBeInstanceOf(EventoEstandes);
    });

    it('deve lançar BadRequestException se o estande não for encontrado', async () => {
      mockEstandesRepository.findOne.mockResolvedValue(null);

      await expect(
        service.obtemEstande('id-invalido', 'cliente-1')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se o cliente não tiver acesso', async () => {
      mockEstandesRepository.findOne.mockResolvedValue({
        ...mockEstande,
        evento: { clienteId: 'outro-cliente' },
      });

      await expect(
        service.obtemEstande('estande-1', 'cliente-1')
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // remover
  // ────────────────────────────────────────────────────────────────────────
  describe('remover', () => {
    it('deve remover um estande sem imagem com sucesso', async () => {
      mockEstandesRepository.findOne.mockResolvedValue({
        ...mockEstande,
        imagem: null,
      });

      const result = await service.remover('estande-1', mockOrganizador);

      expect(result).toBe('web.ESTANDES.EXCLUIDO_SUCESSO');
      expect(mockS3Service.deleteImage).not.toHaveBeenCalled();
      expect(mockEstandesRepository.softRemove).toHaveBeenCalled();
    });

    it('deve remover um estande com imagem (e deletar do S3)', async () => {
      mockEstandesRepository.findOne.mockResolvedValue({
        ...mockEstande,
        imagem: { s3Key: 's3-key-do-estande' },
      });
      mockS3Service.deleteImage.mockResolvedValue(true);

      const result = await service.remover('estande-1', mockOrganizador);

      expect(result).toBe('web.ESTANDES.EXCLUIDO_SUCESSO');
      expect(mockS3Service.deleteImage).toHaveBeenCalledWith(
        's3-key-do-estande'
      );
      expect(mockEstandesImagemRepository.remove).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException se o estande não for encontrado', async () => {
      mockEstandesRepository.findOne.mockResolvedValue(null);

      await expect(
        service.remover('id-invalido', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se o cliente não tiver acesso', async () => {
      mockEstandesRepository.findOne.mockResolvedValue({
        ...mockEstande,
        evento: { clienteId: 'outro-cliente' },
      });

      await expect(
        service.remover('estande-1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // adicionaImagemEstande
  // ────────────────────────────────────────────────────────────────────────
  describe('adicionaImagemEstande', () => {
    const mockFile = {
      mimetype: 'image/jpeg',
      originalname: 'test.jpg',
      size: 1024,
      buffer: Buffer.from('test'),
    } as Express.Multer.File;

    it('deve adicionar uma imagem ao estande com sucesso', async () => {
      mockEstandesRepository.findOne.mockResolvedValue(mockEstande);
      mockCryptoService.generateRandomUUIID.mockReturnValue('uuid');
      mockS3Service.uploadImage.mockResolvedValue('s3-key');
      mockS3Service.getPublicUrl.mockReturnValue(
        'https://cdn.example.com/img.jpg'
      );
      mockEstandesImagemRepository.findOne.mockResolvedValue(null);
      mockEstandesImagemRepository.save.mockResolvedValue({});

      jest
        .spyOn(service, 'removeImagemEstande')
        .mockResolvedValue('web.ESTANDES.IMAGEM_REMOVIDA');

      const result = await service.adicionaImagemEstande(
        'estande-1',
        mockFile,
        mockOrganizador
      );

      expect(result).toBe('web.ESTANDES.IMAGEM_ATUALIZADA');
      expect(mockS3Service.uploadImage).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException para tipo MIME inválido', async () => {
      mockEstandesRepository.findOne.mockResolvedValue(mockEstande);
      const invalidFile = {
        ...mockFile,
        mimetype: 'application/pdf',
      } as Express.Multer.File;

      await expect(
        service.adicionaImagemEstande('estande-1', invalidFile, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se o estande não for encontrado', async () => {
      mockEstandesRepository.findOne.mockResolvedValue(null);

      await expect(
        service.adicionaImagemEstande('id-invalido', mockFile, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se o cliente não tiver acesso', async () => {
      mockEstandesRepository.findOne.mockResolvedValue({
        ...mockEstande,
        evento: { clienteId: 'outro-cliente' },
      });

      await expect(
        service.adicionaImagemEstande('estande-1', mockFile, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // removeImagemEstande
  // ────────────────────────────────────────────────────────────────────────
  describe('removeImagemEstande', () => {
    it('deve remover a imagem do estande com sucesso', async () => {
      mockEstandesRepository.findOne.mockResolvedValue(mockEstande);
      mockEstandesImagemRepository.findOne.mockResolvedValue({
        id: 'img-1',
        s3Key: 's3-key',
      });
      mockS3Service.deleteImage.mockResolvedValue(true);

      const result = await service.removeImagemEstande(
        'estande-1',
        'cliente-1'
      );

      expect(result).toBe('web.ESTANDES.IMAGEM_REMOVIDA');
      expect(mockS3Service.deleteImage).toHaveBeenCalledWith('s3-key');
      expect(mockEstandesImagemRepository.remove).toHaveBeenCalled();
    });

    it('deve retornar mensagem SEM_IMAGEM se não houver imagem cadastrada', async () => {
      mockEstandesRepository.findOne.mockResolvedValue(mockEstande);
      mockEstandesImagemRepository.findOne.mockResolvedValue(null);

      const result = await service.removeImagemEstande(
        'estande-1',
        'cliente-1'
      );

      expect(result).toBe('web.ESTANDES.SEM_IMAGEM');
      expect(mockS3Service.deleteImage).not.toHaveBeenCalled();
    });

    it('deve lançar BadRequestException se o estande não for encontrado', async () => {
      mockEstandesRepository.findOne.mockResolvedValue(null);

      await expect(
        service.removeImagemEstande('id-invalido', 'cliente-1')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se o cliente não tiver acesso', async () => {
      mockEstandesRepository.findOne.mockResolvedValue({
        ...mockEstande,
        evento: { clienteId: 'outro-cliente' },
      });

      await expect(
        service.removeImagemEstande('estande-1', 'cliente-1')
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // getQrCodeEstande
  // ────────────────────────────────────────────────────────────────────────
  describe('getQrCodeEstande', () => {
    it('deve retornar buffer do PDF e o nome do arquivo', async () => {
      const testEstande = { ...mockEstande, nome: 'Estande Teste' };
      mockEstandesRepository.findOne.mockResolvedValue(testEstande);

      const result = await service.getQrCodeEstande('estande-1', mockOrganizador);

      expect(result.buffer).toBeInstanceOf(Buffer);
      expect(result.filename).toBe('qrcode-estande-teste.pdf');
    });

    it('deve lançar BadRequestException se o estande não for encontrado', async () => {
      mockEstandesRepository.findOne.mockResolvedValue(null);

      await expect(
        service.getQrCodeEstande('id-invalido', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se o cliente não tiver acesso', async () => {
      mockEstandesRepository.findOne.mockResolvedValue({
        ...mockEstande,
        evento: { clienteId: 'outro-cliente' },
      });

      await expect(
        service.getQrCodeEstande('estande-1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });
});
