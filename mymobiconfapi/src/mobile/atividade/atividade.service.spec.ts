import { Test, TestingModule } from '@nestjs/testing';
import { AtividadeService } from './atividade.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { AtividadeParticipante } from '../../core/entities/atividade/atividade-participante.entity';
import { Tag } from '../../core/entities/tag/tag.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

describe('AtividadeService', () => {
  let service: AtividadeService;
  let mockAtividadeRepository: any;
  let mockAtividadeParticipanteRepository: any;
  let mockTagRepository: any;
  let mockEventEmitter: any;
  let mockAppI18nService: any;

  beforeEach(async () => {
    mockAtividadeRepository = {
      createQueryBuilder: jest.fn(),
      findOne: jest.fn(),
      findOneBy: jest.fn(),
    };

    mockAtividadeParticipanteRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    };

    mockTagRepository = {
      createQueryBuilder: jest.fn(),
    };

    mockEventEmitter = {
      emit: jest.fn(),
    };

    mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };



    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AtividadeService,
        { provide: getRepositoryToken(Atividade), useValue: mockAtividadeRepository },
        { provide: getRepositoryToken(AtividadeParticipante), useValue: mockAtividadeParticipanteRepository },
        { provide: getRepositoryToken(Tag), useValue: mockTagRepository },
        { provide: EventEmitter2, useValue: mockEventEmitter },
        { provide: AppI18nService, useValue: mockAppI18nService },
      ],
    }).compile();

    service = module.get<AtividadeService>(AtividadeService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('encontrarTodasPorParticipante', () => {
    it('deve retornar atividades e tags', async () => {
      const tagQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([{ id: 'tag1' }]),
      };
      mockTagRepository.createQueryBuilder.mockReturnValue(tagQueryBuilder);

      const atividadeQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        leftJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        addGroupBy: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([{ id: 'atividade1' }]),
      };
      mockAtividadeRepository.createQueryBuilder.mockReturnValue(atividadeQueryBuilder);

      const result = await service.encontrarTodasPorParticipante('evento1', 'participante1');
      expect(result.atividades).toHaveLength(1);
      expect(result.tags).toHaveLength(1);
    });
  });

  describe('subscribeAtividade', () => {
    it('deve inscrever participante', async () => {
      mockAtividadeRepository.findOneBy.mockResolvedValue({ id: 'a1', eventoId: 'e1' });
      mockAtividadeParticipanteRepository.findOne.mockResolvedValue(null);
      mockAtividadeParticipanteRepository.save.mockResolvedValue({});

      const result = await service.subscribeAtividade('a1', 'p1');
      expect(result).toBe('mobile.ATIVIDADE.INSCRICAO_SUCESSO');
      expect(mockEventEmitter.emit).toHaveBeenCalled();
    });

    it('deve falhar se já inscrito', async () => {
      mockAtividadeRepository.findOneBy.mockResolvedValue({ id: 'a1', eventoId: 'e1' });
      mockAtividadeParticipanteRepository.findOne.mockResolvedValue({ id: 'existing' });

      await expect(service.subscribeAtividade('a1', 'p1')).rejects.toThrow(BadRequestException);
    });

    it('deve falhar se atividade não existir', async () => {
      mockAtividadeRepository.findOneBy.mockResolvedValue(null);

      await expect(service.subscribeAtividade('a1', 'p1')).rejects.toThrow(BadRequestException);
    });
  });

  describe('unsubscribeAtividade', () => {
    it('deve desinscrever participante', async () => {
      mockAtividadeParticipanteRepository.findOne.mockResolvedValue({
        id: 'sub1',
        atividade: { eventoId: 'e1' }
      });
      mockAtividadeParticipanteRepository.delete.mockResolvedValue({});

      const result = await service.unsubscribeAtividade('a1', 'p1');
      expect(result).toBe('mobile.ATIVIDADE.DESINSCRICAO_SUCESSO');
      expect(mockEventEmitter.emit).toHaveBeenCalled();
    });

    it('deve falhar se inscrição não for encontrada', async () => {
      mockAtividadeParticipanteRepository.findOne.mockResolvedValue(null);

      await expect(service.unsubscribeAtividade('a1', 'p1')).rejects.toThrow(BadRequestException);
    });
  });


});
