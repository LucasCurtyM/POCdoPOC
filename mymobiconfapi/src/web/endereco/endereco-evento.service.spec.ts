import { Test, TestingModule } from '@nestjs/testing';
import { EnderecoEventoService } from './endereco-evento.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EnderecoEvento } from '../../core/entities/endereco/endereco-evento.entity';
import { EnderecoEventoLugares } from '../../core/entities/endereco/endereco-evento-lugares.entity';
import { QrCodeSala } from '../../core/entities/qrcode/qrcode_sala.entity';
import { DataSource } from 'typeorm';
import { BadRequestException } from '@nestjs/common';
import { CriarEnderecoEventoDto } from './dto/criar-endereco-evento.dto';
import { AtualizarEnderecoEventoDto } from './dto/atualizar-endereco-evento.dto';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { GetEnderecoQueryParamsDto } from './dto/get-endereco-query-params.dto';

describe('EnderecoEventoService', () => {
  let service: EnderecoEventoService;
  let mockEnderecoEventoRepository: any;
  let mockEnderecoEventoLugaresRepository: any;
  let mockQrCodeSalaRepository: any;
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
        softDelete: jest.fn(),
      },
    };

    mockEnderecoEventoRepository = {
      save: jest.fn(),
      find: jest.fn(),
      findOne: jest.fn(),
    };

    mockEnderecoEventoLugaresRepository = {}; // Not used yet
    mockQrCodeSalaRepository = {}; // Not used yet

    mockDataSource = {
      createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
    };

    const mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EnderecoEventoService,
        {
          provide: getRepositoryToken(EnderecoEvento),
          useValue: mockEnderecoEventoRepository,
        },
        {
          provide: getRepositoryToken(EnderecoEventoLugares),
          useValue: mockEnderecoEventoLugaresRepository,
        },
        {
          provide: getRepositoryToken(QrCodeSala),
          useValue: mockQrCodeSalaRepository,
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

    service = module.get<EnderecoEventoService>(EnderecoEventoService);
  });

  describe('create', () => {
    it('deve criar endereço com sucesso', async () => {
      mockEnderecoEventoRepository.save.mockResolvedValue({});

      const dto = new CriarEnderecoEventoDto();
      dto.logradouro = 'Rua Teste';
      dto.numero = '123';
      dto.bairro = 'Bairro';
      dto.cidade = 'Cidade';
      dto.cep = '12345-678';
      dto.estado = 'ES';
      dto.pais = 'Brasil';

      const result = await service.create(dto, mockOrganizador as any);
      expect(result).toBe('web.ENDERECO.CADASTRADO_SUCESSO');
      expect(mockEnderecoEventoRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          clienteId: 'cliente123',
          enderecoCompleto:
            'Rua Teste, 123, Bairro, Cidade, 12345-678, ES, Brasil',
        })
      );
    });
  });

  describe('findAll', () => {
    it('deve retornar todos os endereços do cliente com paginação', async () => {
      const enderecosMock = [{ id: 'end1' }, { id: 'end2' }];
      const totalMock = 2;

      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest
          .fn()
          .mockResolvedValue([enderecosMock, totalMock]),
      };

      mockEnderecoEventoRepository.createQueryBuilder = jest
        .fn()
        .mockReturnValue(mockQueryBuilder);

      const queryDto = new GetEnderecoQueryParamsDto();
      queryDto.page = 1;
      queryDto.limit = 10;

      const result = await service.findAll('cliente123', queryDto);

      expect(result.data).toHaveLength(2);
      expect(result.totalItems).toBe(2);
      expect(result.totalPages).toBe(1);
      expect(result.currentPage).toBe(1);
      expect(
        mockEnderecoEventoRepository.createQueryBuilder
      ).toHaveBeenCalledWith('endereco_evento');
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'endereco_evento.clienteId = :clienteID',
        { clienteID: 'cliente123' }
      );
    });
  });

  describe('findOneById', () => {
    it('deve lançar exceção se endereço não encontrado', async () => {
      mockEnderecoEventoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.findOneById('end1', mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se endereço pertencer a outro cliente', async () => {
      mockEnderecoEventoRepository.findOne.mockResolvedValue({
        id: 'end1',
        clienteId: 'outroCliente',
      });

      await expect(
        service.findOneById('end1', mockOrganizador as any)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve retornar o endereço', async () => {
      mockEnderecoEventoRepository.findOne.mockResolvedValue({
        id: 'end1',
        clienteId: 'cliente123',
      });

      const result = await service.findOneById('end1', mockOrganizador as any);
      expect(result.id).toBe('end1');
    });
  });

  describe('update', () => {
    it('deve atualizar endereço com sucesso', async () => {
      mockEnderecoEventoRepository.findOne.mockResolvedValue({
        id: 'end1',
        clienteId: 'cliente123',
        logradouro: 'Rua Velha',
      });
      mockEnderecoEventoRepository.save.mockResolvedValue({});

      const dto = new AtualizarEnderecoEventoDto();
      dto.logradouro = 'Rua Nova';
      dto.numero = '123';
      dto.bairro = 'Bairro';
      dto.cidade = 'Cidade';
      dto.cep = '12345-678';
      dto.estado = 'ES';
      dto.pais = 'Brasil';

      const result = await service.update('end1', dto, mockOrganizador as any);
      expect(result).toBe('web.ENDERECO.ATUALIZADO_SUCESSO');
      expect(mockEnderecoEventoRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          logradouro: 'Rua Nova',
          enderecoCompleto:
            'Rua Nova, 123, Bairro, Cidade, 12345-678, ES, Brasil',
        })
      );
    });
  });

  describe('remove', () => {
    it('deve remover endereço com sucesso', async () => {
      mockEnderecoEventoRepository.findOne.mockResolvedValue({
        id: 'end1',
        clienteId: 'cliente123',
      });
      mockQueryRunner.manager.save.mockResolvedValue({});
      mockQueryRunner.manager.softDelete.mockResolvedValue({});

      const result = await service.remove('end1', mockOrganizador as any);
      expect(result).toBe('web.ENDERECO.REMOVIDO_SUCESSO');
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.manager.softDelete).toHaveBeenCalledWith(
        EnderecoEvento,
        'end1'
      );
    });
  });
});
