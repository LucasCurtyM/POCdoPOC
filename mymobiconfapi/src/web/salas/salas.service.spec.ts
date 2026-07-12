import { Test, TestingModule } from '@nestjs/testing';
import { SalasService } from './salas.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EnderecoEventoLugares } from 'src/core/entities/endereco/endereco-evento-lugares.entity';
import { EnderecoEvento } from 'src/core/entities/endereco/endereco-evento.entity';
import { QrCodeSala } from 'src/core/entities/qrcode/qrcode_sala.entity';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { DataSource, QueryRunner, Repository } from 'typeorm';
import { BadRequestException } from '@nestjs/common';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { CriarEnderecoEventoLugarDto } from './dto/criar-endereco-evento-lugar.dto';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

import { GetSalasQueryParamsDto } from './dto/get-salas-query-params.dto';

// Mocks
jest.mock('uuid', () => ({
  v4: jest.fn().mockReturnValue('uuid-test'),
}));

jest.mock('qrcode', () => ({
  toBuffer: jest.fn().mockResolvedValue(Buffer.from('qr-code')),
}));

jest.mock('pdfkit', () => {
  return class {
    page = { width: 595, height: 842 };
    constructor() {}
    on(event, cb) {
      if (event === 'end') {
        process.nextTick(cb);
      }
      return this;
    }
    registerFont = jest.fn().mockReturnThis();
    font = jest.fn().mockReturnThis();
    rect = jest.fn().mockReturnThis();
    fill = jest.fn().mockReturnThis();
    image = jest.fn().mockReturnThis();
    fontSize = jest.fn().mockReturnThis();
    fillColor = jest.fn().mockReturnThis();
    text = jest.fn().mockReturnThis();
    widthOfString = jest.fn().mockReturnValue(100);
    heightOfString = jest.fn().mockReturnValue(10);
    save = jest.fn().mockReturnThis();
    translate = jest.fn().mockReturnThis();
    scale = jest.fn().mockReturnThis();
    restore = jest.fn().mockReturnThis();
    end = jest.fn();
  };
});

describe('SalasService', () => {
  let service: SalasService;
  let dataSource: DataSource;

  const mockEnderecoEventoRepository = {
    findOne: jest.fn(),
  };

  const mockEnderecoEventoLugaresRepository = {
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockQrCodeSalaRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
  };

  const mockAtividadeRepository = {
    findOne: jest.fn(),
  };

  const mockQueryRunner = {
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    rollbackTransaction: jest.fn(),
    release: jest.fn(),
    manager: {
      findOne: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
  } as unknown as QueryRunner;

  const mockDataSource = {
    createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
  };

  const mockAppI18nService = {
    t: jest.fn().mockImplementation((key) => key),
  };

  const mockOrganizador = {
    id: 'organizador-id',
    clienteId: 'cliente-id',
  } as ClienteOrganizadores;

  const mockEndereco = {
    id: 'endereco-id',
    clienteId: 'cliente-id',
  } as EnderecoEvento;

  const mockLugar = {
    id: 'lugar-id',
    enderecoId: 'endereco-id',
    nome: 'Sala 1',
    enderecoEvento: mockEndereco,
    qrCodeSala: { code: 'code' },
  } as EnderecoEventoLugares;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalasService,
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
          provide: getRepositoryToken(Atividade),
          useValue: mockAtividadeRepository,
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

    service = module.get<SalasService>(SalasService);
    dataSource = module.get(DataSource);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('deve ser definido', () => {
    expect(service).toBeDefined();
  });

  describe('createEnderecoLugar', () => {
    const createDto: CriarEnderecoEventoLugarDto = {
      enderecoId: 'endereco-id',
      nome: 'Sala Teste',
      detalhes: 'Detalhes da sala',
    };

    it('deve criar um lugar com sucesso', async () => {
      mockEnderecoEventoRepository.findOne.mockResolvedValue(mockEndereco);
      mockEnderecoEventoLugaresRepository.save.mockResolvedValue(mockLugar);
      mockQrCodeSalaRepository.findOne.mockResolvedValue(null);
      mockQrCodeSalaRepository.save.mockResolvedValue({});

      const result = await service.createEnderecoLugar(
        createDto,
        mockOrganizador
      );

      expect(result).toEqual(mockLugar);
      expect(mockEnderecoEventoLugaresRepository.save).toHaveBeenCalled();
      expect(mockQrCodeSalaRepository.save).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException se o endereço não for encontrado', async () => {
      mockEnderecoEventoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.createEnderecoLugar(createDto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se não autorizado', async () => {
      mockEnderecoEventoRepository.findOne.mockResolvedValue({
        ...mockEndereco,
        clienteId: 'other',
      });

      await expect(
        service.createEnderecoLugar(createDto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se QR Code já existir', async () => {
      mockEnderecoEventoRepository.findOne.mockResolvedValue(mockEndereco);
      mockEnderecoEventoLugaresRepository.save.mockResolvedValue(mockLugar);
      mockQrCodeSalaRepository.findOne.mockResolvedValue({ id: 'qr-id' });

      await expect(
        service.createEnderecoLugar(createDto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findAllLugares', () => {
    it('deve retornar lugares com paginação', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[mockLugar], 1]),
      };

      mockEnderecoEventoLugaresRepository.createQueryBuilder = jest
        .fn()
        .mockReturnValue(mockQueryBuilder);

      const queryDto = new GetSalasQueryParamsDto();
      queryDto.enderecoId = 'endereco-id';
      queryDto.page = 1;

      const result = await service.findAllLugares(queryDto, 'cliente-id');

      expect(result.data).toHaveLength(1);
      expect(result.totalItems).toBe(1);
      expect(
        mockEnderecoEventoLugaresRepository.createQueryBuilder
      ).toHaveBeenCalledWith('endereco_evento_lugares');
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'endereco_evento_lugares.enderecoId = :enderecoId',
        { enderecoId: 'endereco-id' }
      );
    });
  });

  describe('removeLugar', () => {
    it('deve remover o lugar com sucesso', async () => {
      (mockQueryRunner.manager.findOne as jest.Mock).mockResolvedValue(
        mockLugar
      );
      (mockQueryRunner.manager.count as jest.Mock).mockResolvedValue(0);

      const result = await service.removeLugar('lugar-id', mockOrganizador);

      expect(result).toBe('web.SALAS.REMOVIDO_SUCESSO');
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException se o lugar não for encontrado', async () => {
      (mockQueryRunner.manager.findOne as jest.Mock).mockResolvedValue(null);

      await expect(
        service.removeLugar('lugar-id', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException se não autorizado', async () => {
      const unauthorizedLugar = {
        ...mockLugar,
        enderecoEvento: { clienteId: 'other' },
      };
      (mockQueryRunner.manager.findOne as jest.Mock).mockResolvedValue(
        unauthorizedLugar
      );

      await expect(
        service.removeLugar('lugar-id', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
    });

    it('deve lançar BadRequestException se a sala estiver em uso por uma atividade', async () => {
      (mockQueryRunner.manager.findOne as jest.Mock).mockResolvedValue(
        mockLugar
      );
      (mockQueryRunner.manager.count as jest.Mock).mockResolvedValue(1);

      await expect(
        service.removeLugar('lugar-id', mockOrganizador)
      ).rejects.toThrow(BadRequestException);
      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
    });
  });

  describe('updateLugar', () => {
    const updateDto = {
      nome: 'Sala Atualizada',
      detalhes: 'Detalhes Atualizados',
    };

    it('deve atualizar o lugar com sucesso (sem mudar enderecoId)', async () => {
      mockEnderecoEventoLugaresRepository.findOne.mockResolvedValue(mockLugar);
      mockEnderecoEventoLugaresRepository.save.mockResolvedValue({
        ...mockLugar,
        ...updateDto,
      });

      const result = await service.updateLugar(
        'lugar-id',
        updateDto,
        mockOrganizador
      );

      expect(result.nome).toBe('Sala Atualizada');
      expect(mockEnderecoEventoLugaresRepository.save).toHaveBeenCalled();
    });

    it('deve atualizar o lugar com sucesso (mudando enderecoId válido)', async () => {
      const dtoComEndereco = { ...updateDto, enderecoId: 'novo-endereco-id' };
      mockEnderecoEventoLugaresRepository.findOne.mockResolvedValue(mockLugar);
      mockEnderecoEventoRepository.findOne.mockResolvedValue({
        id: 'novo-endereco-id',
        clienteId: mockOrganizador.clienteId,
      });
      mockEnderecoEventoLugaresRepository.save.mockResolvedValue({
        ...mockLugar,
        ...dtoComEndereco,
      });

      const result = await service.updateLugar(
        'lugar-id',
        dtoComEndereco,
        mockOrganizador
      );

      expect(mockEnderecoEventoRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'novo-endereco-id', deletedAt: null },
      });
      expect(result.enderecoId).toBe('novo-endereco-id');
    });

    it('deve lançar BadRequestException se o lugar não existir', async () => {
      mockEnderecoEventoLugaresRepository.findOne.mockResolvedValue(null);

      await expect(
        service.updateLugar('lugar-id', updateDto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se a sala pertencer a outro cliente', async () => {
      mockEnderecoEventoLugaresRepository.findOne.mockResolvedValue({
        ...mockLugar,
        enderecoEvento: { clienteId: 'other' },
      });

      await expect(
        service.updateLugar('lugar-id', updateDto, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se o novo enderecoId não existir ou for de outro cliente', async () => {
      const dtoComEndereco = { ...updateDto, enderecoId: 'novo-endereco-id' };
      mockEnderecoEventoLugaresRepository.findOne.mockResolvedValue(mockLugar);
      mockEnderecoEventoRepository.findOne.mockResolvedValue(null);

      await expect(
        service.updateLugar('lugar-id', dtoComEndereco, mockOrganizador)
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getQrCodeSala', () => {
    it('deve retornar buffer do PDF e o nome do arquivo', async () => {
      const testLugar = { ...mockLugar, nome: 'Sala 1' };
      mockEnderecoEventoLugaresRepository.findOne.mockResolvedValue(testLugar);

      const result = await service.getQrCodeSala('lugar-id', 'evento-id', 'cliente-id');

      expect(result.buffer).toBeInstanceOf(Buffer);
      expect(result.filename).toBe('qrcode-web.salas.rotulo_pdf-|-sala-1.pdf');
    });

    it('deve lançar BadRequestException se o lugar não for encontrado', async () => {
      mockEnderecoEventoLugaresRepository.findOne.mockResolvedValue(null);

      await expect(
        service.getQrCodeSala('lugar-id', 'evento-id', 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se não autorizado', async () => {
      mockEnderecoEventoLugaresRepository.findOne.mockResolvedValue({
        ...mockLugar,
        enderecoEvento: { clienteId: 'other' },
      });

      await expect(
        service.getQrCodeSala('lugar-id', 'evento-id', 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar BadRequestException se falta QR Code', async () => {
      mockEnderecoEventoLugaresRepository.findOne.mockResolvedValue({
        ...mockLugar,
        qrCodeSala: null,
      });

      await expect(
        service.getQrCodeSala('lugar-id', 'evento-id', 'cliente-id')
      ).rejects.toThrow(BadRequestException);
    });
  });
});
