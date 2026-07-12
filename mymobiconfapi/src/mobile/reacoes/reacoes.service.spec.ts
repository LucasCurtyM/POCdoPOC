import { Test, TestingModule } from '@nestjs/testing';
import { ReacoesService } from './reacoes.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { AtividadeReacoes } from '../../core/entities/atividade/atividade-reacoes.entity';
import { AtividadeReacaoCategorias } from '../../core/entities/atividade/atividade-reacao-categorias.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BadRequestException } from '@nestjs/common';
import { CriarAtividadeReacoesDto } from './dto/criar-atividade-avaliacoes.dto';
import { ParticipanteAcaoCategoriaEnum } from '../../core/enum/participante-acao-categoria.enum';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

describe('ReacoesService', () => {
  let service: ReacoesService;
  let mockAtividadeRepository: any;
  let mockAtividadeReacoesRepository: any;
  let mockAtividadeReacaoCategoriasRepository: any;
  let mockEventEmitter: any;
  let mockAppI18nService: any;

  beforeEach(async () => {
    mockAtividadeRepository = {
      findOne: jest.fn(),
    };
    mockAtividadeReacoesRepository = {
      save: jest.fn(),
    };
    mockAtividadeReacaoCategoriasRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
    };
    mockEventEmitter = {
      emit: jest.fn(),
    };
    mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };



    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReacoesService,
        { provide: getRepositoryToken(Atividade), useValue: mockAtividadeRepository },
        { provide: getRepositoryToken(AtividadeReacoes), useValue: mockAtividadeReacoesRepository },
        { provide: getRepositoryToken(AtividadeReacaoCategorias), useValue: mockAtividadeReacaoCategoriasRepository },
        { provide: EventEmitter2, useValue: mockEventEmitter },
        { provide: AppI18nService, useValue: mockAppI18nService },
      ],
    }).compile();

    service = module.get<ReacoesService>(ReacoesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createAtividadeReacao', () => {
    it('deve criar uma reação com sucesso', async () => {
      const dto: CriarAtividadeReacoesDto = {
        atividadeId: 'atividade1',
        reacaoCategoriaId: 'cat1',
      };
      const participanteId = 'part1';

      mockAtividadeRepository.findOne.mockResolvedValue({ id: 'atividade1', eventoId: 'evento1' });
      mockAtividadeReacaoCategoriasRepository.findOne.mockResolvedValue({ id: 'cat1' });
      mockAtividadeReacoesRepository.save.mockResolvedValue({});

      const result = await service.createAtividadeReacao(dto, participanteId);

      expect(result).toBe('mobile.REACOES.AVALIACAO_CRIADA');
      expect(mockAtividadeReacoesRepository.save).toHaveBeenCalledWith(expect.objectContaining({
        atividadeId: 'atividade1',
        participanteId: 'part1',
      }));
      expect(mockEventEmitter.emit).toHaveBeenCalledWith('acao.participante', expect.objectContaining({
        acaoCategoria: ParticipanteAcaoCategoriaEnum.ReagirAtividade,
        entidadeId: 'atividade1',
        participanteId: 'part1',
      }));
    });

    it('deve lançar exceção se atividade não for encontrada', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue(null);
      mockAtividadeReacaoCategoriasRepository.findOne.mockResolvedValue({ id: 'cat1' });
      const dto: CriarAtividadeReacoesDto = { atividadeId: 'atividade1', reacaoCategoriaId: 'cat1' };

      await expect(service.createAtividadeReacao(dto, 'part1'))
        .rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se categoria de reação não for encontrada', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue({ id: 'atividade1' });
      mockAtividadeReacaoCategoriasRepository.findOne.mockResolvedValue(null);
      const dto: CriarAtividadeReacoesDto = { atividadeId: 'atividade1', reacaoCategoriaId: 'cat1' };

      await expect(service.createAtividadeReacao(dto, 'part1'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('encontrarReacaoCategorias', () => {
    it('deve retornar lista de categorias', async () => {
      const categorias = [{ id: 'cat1', nome: 'Like' }];
      mockAtividadeReacaoCategoriasRepository.find.mockResolvedValue(categorias);

      const result = await service.encontrarReacaoCategorias();

      expect(result).toEqual(categorias);
    });
  });
});
