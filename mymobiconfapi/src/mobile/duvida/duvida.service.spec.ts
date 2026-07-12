import { Test, TestingModule } from '@nestjs/testing';
import { DuvidaService } from './duvida.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Duvida } from '../../core/entities/duvida/duvida.entity';
import { DuvidaRelevancia } from '../../core/entities/duvida/duvida_relevancia.entity';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { BadRequestException } from '@nestjs/common';
import { CriarDuvidaDto } from './dto/criar-duvida.dto';
import { GetDuvidasQueryParamsDTO } from './dto/duvida-query-dto';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { OrderEnum } from '../../core/utils/paginacao.dto';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

describe('DuvidaService', () => {
  let service: DuvidaService;
  let mockDuvidaRepository: any;
  let mockDuvidaRelevanciaRepository: any;
  let mockAtividadeRepository: any;
  let mockEventEmitter: any;
  let mockAppI18nService: any;

  beforeEach(async () => {
    mockDuvidaRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
      createQueryBuilder: jest.fn(),
    };

    mockDuvidaRelevanciaRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    };

    mockAtividadeRepository = {
      findOne: jest.fn(),
      findBy: jest.fn(),
      findOneBy: jest.fn(),
    };

    mockEventEmitter = { emit: jest.fn() };

    mockAppI18nService = {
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
          provide: getRepositoryToken(DuvidaRelevancia),
          useValue: mockDuvidaRelevanciaRepository,
        },
        {
          provide: getRepositoryToken(Atividade),
          useValue: mockAtividadeRepository,
        },
        { provide: EventEmitter2, useValue: mockEventEmitter },
        { provide: AppI18nService, useValue: mockAppI18nService },
      ],
    }).compile();

    service = module.get<DuvidaService>(DuvidaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createDuvida', () => {
    it('deve lançar exceção se a atividade não for encontrada', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue(null);

      const dto = new CriarDuvidaDto();
      dto.atividadeId = 'atividade123';
      dto.duvida = 'Minha dúvida';

      await expect(
        service.createDuvida(dto, 'participante123')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se o evento não for encontrado na atividade', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue({ id: 'atividade123', evento: null });

      const dto = new CriarDuvidaDto();
      dto.atividadeId = 'atividade123';
      dto.duvida = 'Minha dúvida';

      await expect(
        service.createDuvida(dto, 'participante123')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve criar uma nova dúvida com sucesso', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue({
        id: 'atividade123',
        evento: { id: 'evento123' }
      });
      mockDuvidaRepository.save.mockResolvedValue({ id: 'd1' });

      const dto = new CriarDuvidaDto();
      dto.atividadeId = 'atividade123';
      dto.duvida = 'Minha dúvida';

      const result = await service.createDuvida(dto, 'participante123');
      expect(mockDuvidaRepository.save).toHaveBeenCalled();
      expect(mockEventEmitter.emit).toHaveBeenCalled();
      expect(result).toEqual({ id: 'd1' });
    });
  });

  describe('like', () => {
    it('deve remover o like se já existir', async () => {
      const likeMock = { id: 'like123', duvidaId: 'duvida123' };
      mockDuvidaRelevanciaRepository.findOne.mockResolvedValue(likeMock);
      mockDuvidaRelevanciaRepository.delete.mockResolvedValue({});

      const result = await service.like('duvida123', 'participante123');
      expect(mockDuvidaRelevanciaRepository.delete).toHaveBeenCalled();
      expect(result).toBe('mobile.DUVIDA.LIKE_REMOVIDO');
    });

    it('deve adicionar um novo like se não existir', async () => {
      mockDuvidaRelevanciaRepository.findOne.mockResolvedValue(null);
      mockDuvidaRelevanciaRepository.save.mockResolvedValue({});

      const result = await service.like('duvida123', 'participante123');
      expect(mockDuvidaRelevanciaRepository.save).toHaveBeenCalled();
      expect(result).toBe('mobile.DUVIDA.LIKE_ADICIONADO');
    });
  });

  describe('findAllDuvidasByParticipante', () => {
    it('deve retornar dúvidas com paginação', async () => {
      const queryBuilderMock = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[{ id: 'duvida1' }], 1]),
      };

      mockDuvidaRepository.createQueryBuilder.mockReturnValue(queryBuilderMock);

      const query: GetDuvidasQueryParamsDTO = {
        limit: 10,
        page: 1,
        order: OrderEnum.DESC
      };

      const result = await service.findAllDuvidasByParticipante(query, 'participante123');
      expect(result).toBeDefined();
      expect(result.data).toHaveLength(1);
      expect(result.totalItems).toBe(1);
    });
    it('deve lançar exceção se a atividade não for encontrada', async () => {
      mockAtividadeRepository.findBy.mockResolvedValue(null);

      const query: GetDuvidasQueryParamsDTO = {
        atividadeId: 'atividadeInexistente',
      };

      await expect(
        service.findAllDuvidasByParticipante(query, 'participante123')
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('removeDuvidaParticipante', () => {
    it('deve lançar exceção se a dúvida não for encontrada', async () => {
      mockDuvidaRepository.findOne.mockResolvedValue(null);

      await expect(
        service.removeDuvidaParticipante('duvida123', 'participante123')
      ).rejects.toThrow(BadRequestException);
    });

    it('deve remover a dúvida com sucesso', async () => {
      const duvidaMock = {
        id: 'duvida123',
        participanteId: 'participante123',
        atividadeId: 'a1',
        eventoId: 'e1'
      };

      mockDuvidaRepository.findOne.mockResolvedValue(duvidaMock);
      mockDuvidaRepository.delete.mockResolvedValue({});

      const result = await service.removeDuvidaParticipante(
        'duvida123',
        'participante123'
      );
      expect(mockDuvidaRepository.delete).toHaveBeenCalled();
      expect(mockEventEmitter.emit).toHaveBeenCalled();
      expect(result).toBe('mobile.DUVIDA.REMOVIDA_SUCESSO');
    });
  });
});
