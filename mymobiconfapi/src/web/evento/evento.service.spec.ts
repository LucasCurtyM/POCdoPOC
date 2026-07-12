import { Test, TestingModule } from '@nestjs/testing';
import { EventoService } from './evento.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Evento } from '../../core/entities/evento/evento.entity';
import { EventoConfiguracoes } from '../../core/entities/evento/evento-configuracoes.entity';
import { EnderecoEvento } from '../../core/entities/endereco/endereco-evento.entity';
import { EventoImagens } from '../../core/entities/evento/evento-imagens.entity';
import { DataSource } from 'typeorm';
import { S3Service } from '../../core/modules/aws_image/aws_image.service';
import { CryptoService } from '../../core/modules/crypto/crypto.service';
import { BadRequestException } from '@nestjs/common';
import { CriarEventoDto } from './dto/criar-evento.dto';
import { UpdateEventoDto } from './dto/atualizar-evento.dto';
import { ClienteOrganizadores } from '../../core/entities/cliente/cliente-organizadores.entity';
import { OrderEnum } from '../../core/utils/paginacao.dto';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { EventoCacheService } from './evento-cache.service';
import { EventoCodigo } from '../../core/entities/evento/evento-codigo.entity';

describe('EventoService', () => {
  let service: EventoService;
  let mockEventoRepository: any;
  let mockEventoConfigsRepository: any;
  let mockEnderecoEventoRepository: any;
  let mockEventoImagensRepository: any;
  let mockDataSource: any;
  let mockS3Service: any;
  let mockCryptoService: any;
  let mockQueryRunner: any;
  let mockAppI18nService: any;
  let mockEventoCodigoRepository: any;

  const mockOrganizador = {
    id: 'organizador123',
    clienteId: 'cliente123',
  } as ClienteOrganizadores;

  beforeEach(async () => {
    mockQueryRunner = {
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
      manager: {
        save: jest.fn().mockImplementation((entity, data) => data || entity),
        softDelete: jest.fn(),
        findOne: jest.fn(),
      },
    };

    mockDataSource = {
      createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
    };

    mockEventoRepository = {
      save: jest.fn(),
      createQueryBuilder: jest.fn(),
      findOne: jest.fn(),
    };

    mockEventoConfigsRepository = {
      save: jest.fn(),
    };

    mockEventoCodigoRepository = {
      save: jest.fn(),
    };

    mockEnderecoEventoRepository = {
      findOne: jest.fn(),
    };

    mockEventoImagensRepository = {
      find: jest.fn(),
      save: jest.fn(),
      remove: jest.fn(),
    };

    mockS3Service = {
      uploadImage: jest.fn(),
      getPublicUrl: jest.fn(),
      deleteImage: jest.fn(),
    };

    mockCryptoService = {
      generateRandomUUIID: jest.fn().mockReturnValue('uuid'),
    };

    mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };

    const mockEventoCacheService = {
      inicializarCache: jest.fn(),
      invalidarCache: jest.fn(),
    };


    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventoService,
        {
          provide: getRepositoryToken(Evento),
          useValue: mockEventoRepository,
        },
        {
          provide: getRepositoryToken(EventoConfiguracoes),
          useValue: mockEventoConfigsRepository,
        },
        {
          provide: getRepositoryToken(EnderecoEvento),
          useValue: mockEnderecoEventoRepository,
        },
        {
          provide: getRepositoryToken(EventoImagens),
          useValue: mockEventoImagensRepository,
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
        {
          provide: getRepositoryToken(EventoCodigo),
          useValue: mockEventoCodigoRepository,
        },
      ],
    }).compile();

    service = module.get<EventoService>(EventoService);
  });

  describe('criar', () => {
    it('deve lançar exceção se dataFim menor que dataInicio', async () => {
      const dto = new CriarEventoDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-19';

      await expect(service.criar(mockOrganizador, dto)).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve lançar exceção se endereço não encontrado', async () => {
      const dto = new CriarEventoDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-21';
      dto.enderecoId = 'end1';

      mockEnderecoEventoRepository.findOne.mockResolvedValue(null);

      await expect(service.criar(mockOrganizador, dto)).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve criar evento com sucesso', async () => {
      const dto = new CriarEventoDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-21';
      dto.enderecoId = 'end1';
      dto.configs = { galeriaAtivada: true, galeriaRequerCuradoria: true };

      mockEnderecoEventoRepository.findOne.mockResolvedValue({ id: 'end1' });
      // mock manager.save to return the entity for Evento create
      mockQueryRunner.manager.save.mockImplementation((entity, data) => {
        if (entity === Evento) return { ...data, id: 'evento1' };
        return data;
      });

      const result = await service.criar(mockOrganizador, dto);
      expect(result.id).toBe('evento1');
      expect(mockQueryRunner.manager.save).toHaveBeenCalledWith(
        Evento,
        expect.anything()
      );
      expect(mockQueryRunner.manager.save).toHaveBeenCalledWith(
        EventoConfiguracoes,
        expect.anything()
      );
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });
  });

  describe('encontrarEventosCliente', () => {
    it('deve retornar eventos paginados', async () => {
      const queryBuilderMock = {
        orderBy: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[{ id: 'evento1' }], 1]),
      };

      mockEventoRepository.createQueryBuilder.mockReturnValue(queryBuilderMock);

      const result = await service.encontrarEventosCliente('cliente123', {
        page: 1,
        limit: 10,
        order: OrderEnum.ASC,
        search: 'teste',
      });

      expect(result.data).toHaveLength(1);
      expect(result.totalItems).toBe(1);
    });
  });

  describe('encontrarUmPorId', () => {
    it('deve lançar exceção se evento não encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.encontrarUmPorId('evento1', 'cliente123')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se evento de outro cliente', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'outro',
      });
      await expect(
        service.encontrarUmPorId('evento1', 'cliente123')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar evento', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
      });
      const result = await service.encontrarUmPorId('evento1', 'cliente123');
      expect(result.id).toBe('evento1');
    });
  });

  describe('getDatasEvento', () => {
    it('deve retornar array de datas', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
        dataInicio: '2024-03-20',
        dataFim: '2024-03-22',
      });

      const result = await service.getDatasEvento('evento1', 'cliente123');
      expect(result).toHaveLength(3);
      expect(result).toEqual(['2024-03-20', '2024-03-21', '2024-03-22']);
    });

    it('deve lançar exceção se evento não encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.getDatasEvento('evento1', 'cliente123')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se cliente não autorizado', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'outroCliente',
      });
      await expect(
        service.getDatasEvento('evento1', 'cliente123')
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('atualizar', () => {
    it('deve atualizar evento com sucesso', async () => {
      mockEnderecoEventoRepository.findOne.mockResolvedValue({
        id: 'end1',
        clienteId: 'cliente123',
      });
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
        configuracoes: {},
      });

      const dto = new UpdateEventoDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-21';
      dto.enderecoId = 'end1';

      const result = await service.atualizar('evento1', dto, mockOrganizador);

      expect(result).toBe('web.EVENTO.ATUALIZADO_SUCESSO');
      expect(mockQueryRunner.manager.save).toHaveBeenCalled();
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });

    it('deve lançar exceção se dataFim menor que dataInicio', async () => {
      const dto = new UpdateEventoDto();
      dto.dataInicio = '2024-03-20';
      dto.dataFim = '2024-03-19';

      await expect(
        service.atualizar('evento1', dto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se endereço não encontrado', async () => {
      const dto = new UpdateEventoDto();
      dto.enderecoId = 'end1';
      mockEnderecoEventoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.atualizar('evento1', dto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se endereço pertence a outro cliente', async () => {
      const dto = new UpdateEventoDto();
      dto.enderecoId = 'end1';
      mockEnderecoEventoRepository.findOne.mockResolvedValue({
        id: 'end1',
        clienteId: 'outro',
      });

      await expect(
        service.atualizar('evento1', dto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se evento não encontrado', async () => {
      const dto = new UpdateEventoDto();
      dto.enderecoId = 'end1';
      mockEnderecoEventoRepository.findOne.mockResolvedValue({
        id: 'end1',
        clienteId: 'cliente123',
      });
      mockEventoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.atualizar('evento1', dto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se organizador não é dono do evento', async () => {
      const dto = new UpdateEventoDto();
      dto.enderecoId = 'end1';
      mockEnderecoEventoRepository.findOne.mockResolvedValue({
        id: 'end1',
        clienteId: 'cliente123',
      });
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'outroCliente',
      });

      await expect(
        service.atualizar('evento1', dto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve criar configuração se não existir', async () => {
      const dto = new UpdateEventoDto();
      dto.enderecoId = 'end1';
      dto.configs = { galeriaAtivada: true, galeriaRequerCuradoria: true };

      mockEnderecoEventoRepository.findOne.mockResolvedValue({
        id: 'end1',
        clienteId: 'cliente123',
      });
      // Evento sem configurações
      const mockEvento = {
        id: 'evento1',
        clienteId: 'cliente123',
        configuracoes: null,
      };
      mockEventoRepository.findOne.mockResolvedValue(mockEvento);

      const configCriada = { id: 'conf1', galeriaAtivada: true };
      mockQueryRunner.manager.save.mockResolvedValue(configCriada);

      await service.atualizar('evento1', dto, mockOrganizador);

      // O evento salvo deve ter a nova configuração
      expect(mockQueryRunner.manager.save).toHaveBeenCalledWith(
        Evento,
        expect.objectContaining({
          configuracoes: expect.objectContaining({ galeriaAtivada: true }),
        })
      );
    });

    it('deve atualizar configuração existente', async () => {
      const dto = new UpdateEventoDto();
      dto.enderecoId = 'end1';
      dto.configs = { galeriaAtivada: false, galeriaRequerCuradoria: false };

      mockEnderecoEventoRepository.findOne.mockResolvedValue({
        id: 'end1',
        clienteId: 'cliente123',
      });
      // Evento com configuração existente
      const mockEvento = {
        id: 'evento1',
        clienteId: 'cliente123',
        configuracoes: { galeriaAtivada: true },
      };
      mockEventoRepository.findOne.mockResolvedValue(mockEvento);

      await service.atualizar('evento1', dto, mockOrganizador);

      // Deve salvar evento com config atualizada
      expect(mockQueryRunner.manager.save).toHaveBeenCalledWith(
        Evento,
        expect.objectContaining({
          configuracoes: expect.objectContaining({ galeriaAtivada: false }),
        })
      );
    });
  });

  describe('adicionaImagensEvento', () => {
    it('deve adicionar imagens com sucesso', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
      });
      mockEventoImagensRepository.find.mockResolvedValue([]);
      mockS3Service.uploadImage.mockResolvedValue('key');
      mockS3Service.getPublicUrl.mockReturnValue('url');
      mockEventoImagensRepository.save.mockResolvedValue({});

      const arquivo = {
        mimetype: 'image/jpeg',
        originalname: 'test.jpg',
        size: 1000,
      } as any;

      const result = await service.adicionaImagensEvento(
        'evento1',
        [arquivo],
        mockOrganizador
      );
      expect(result).toBe('web.EVENTO.IMAGENS_INSERIDAS_SUCESSO');
      expect(mockS3Service.uploadImage).toHaveBeenCalled();
      expect(mockEventoImagensRepository.save).toHaveBeenCalled();
    });

    it('deve lançar exceção se evento não encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.adicionaImagensEvento('evento1', [], mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se cliente não autorizado', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'outroCliente',
      });
      await expect(
        service.adicionaImagensEvento('evento1', [], mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se mimetype inválido', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
      });
      const arquivo = { mimetype: 'application/pdf', originalname: 'test.pdf' };

      await expect(
        service.adicionaImagensEvento(
          'evento1',
          [arquivo] as any,
          mockOrganizador
        )
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('removeImagensEvento', () => {
    it('deve remover imagens com sucesso', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
      });
      mockEventoImagensRepository.find.mockResolvedValue([
        { id: 'img1', s3Key: 'key1' },
      ]);
      mockS3Service.deleteImage.mockResolvedValue();
      mockEventoImagensRepository.remove.mockResolvedValue({});

      const result = await service.removeImagensEvento(
        'evento1',
        { ids: ['img1'] },
        'cliente123'
      );
      expect(result).toBe('web.EVENTO.IMAGENS_REMOVIDAS_SUCESSO');
      expect(mockS3Service.deleteImage).toHaveBeenCalledWith('key1');
    });

    it('deve lançar exceção se evento não encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.removeImagensEvento('evento1', { ids: [] }, 'cliente123')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se cliente não autorizado', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'outroCliente',
      });
      await expect(
        service.removeImagensEvento('evento1', { ids: [] }, 'cliente123')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar mensagem se não houver imagens', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
      });
      mockEventoImagensRepository.find.mockResolvedValue([]);

      const result = await service.removeImagensEvento(
        'evento1',
        { ids: ['img1'] },
        'cliente123'
      );
      expect(result).toBe('web.EVENTO.SEM_IMAGENS');
    });
  });

  describe('removerEvento', () => {
    it('deve remover evento com sucesso', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
        imagens: [],
      });

      const result = await service.removerEvento('evento1', mockOrganizador);
      expect(result).toBe('web.EVENTO.REMOVIDO_SUCESSO');
      expect(mockQueryRunner.manager.softDelete).toHaveBeenCalled();
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });

    it('deve lançar exceção se evento não encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.removerEvento('evento1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se cliente não autorizado', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'outroCliente',
      });
      await expect(
        service.removerEvento('evento1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve realizar rollback em caso de erro', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
        imagens: [],
      });
      mockQueryRunner.manager.save.mockRejectedValue(new Error('Erro DB'));

      await expect(
        service.removerEvento('evento1', mockOrganizador)
      ).rejects.toThrow('Erro DB');
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
    });
  });

  describe('inativar', () => {
    it('deve alternar status do evento', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
        ativo: true,
      });

      const result = await service.inativar('evento1', mockOrganizador);
      expect(result).toContain('web.EVENTO.INATIVADO_SUCESSO');
      expect(mockEventoRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ ativo: false })
      );
    });

    it('deve lançar exceção se evento não encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.inativar('evento1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se cliente não autorizado', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'outroCliente',
      });
      await expect(
        service.inativar('evento1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('atualizarCodigo', () => {
    it('deve lançar exceção se evento não encontrado', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      await expect(
        service.atualizarCodigo('evento1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se cliente não autorizado', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'outroCliente',
      });
      await expect(
        service.atualizarCodigo('evento1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se evento não tiver código', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
        codigo: null,
      });
      await expect(
        service.atualizarCodigo('evento1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se código estiver inativo', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
        codigo: { ativo: false },
      });
      await expect(
        service.atualizarCodigo('evento1', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve atualizar o código se válido e ativo', async () => {
      mockEventoRepository.findOne.mockResolvedValue({
        id: 'evento1',
        clienteId: 'cliente123',
        codigo: { id: 'codigo1', ativo: true, codigo: 'oldcode' },
      });
      mockCryptoService.generateRandomUUIID.mockReturnValue('new-random');

      const result = await service.atualizarCodigo('evento1', mockOrganizador);

      expect(result).toBe('web.EVENTO.CODIGO_ATUALIZADO_SUCESSO');
      expect(mockEventoCodigoRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ ativo: true })
      );
    });
  });
});

