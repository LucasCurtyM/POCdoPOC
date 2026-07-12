import { Test, TestingModule } from '@nestjs/testing';
import { GamificacaoProcessor } from './gamificacao.processor';
import { GamificacaoService } from './gamificacao.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Participante } from '../../../core/entities/participante/participante.entity';
import { Job } from 'bull';

describe('GamificacaoProcessor', () => {
  let processor: GamificacaoProcessor;
  let service: GamificacaoService;
  let repo: any;

  const mockService = {
    registrarAcao: jest.fn(),
    atualizarProgressoMissao: jest.fn(),
    gerarMissoesParaParticipante: jest.fn(),
    verificaPerfilPreenchido: jest.fn(),
    verificarConclusaoMissoes: jest.fn(),
    handleAllMissions: jest.fn(),
  };

  const mockRepo = {
    findOneBy: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GamificacaoProcessor,
        {
          provide: GamificacaoService,
          useValue: mockService,
        },
        {
          provide: getRepositoryToken(Participante),
          useValue: mockRepo,
        },
      ],
    }).compile();

    processor = module.get<GamificacaoProcessor>(GamificacaoProcessor);
    service = module.get<GamificacaoService>(GamificacaoService);
    repo = module.get(getRepositoryToken(Participante));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(processor).toBeDefined();
  });

  describe('handleAtualizarProgresso', () => {
    it('should call service successfully', async () => {
      const job = {
        id: '1',
        data: { participanteId: 'p1', eventoId: 'e1' },
        attemptsMade: 0,
      } as Job;

      await processor.handleAtualizarProgresso(job);
      expect(mockService.atualizarProgressoMissao).toHaveBeenCalledWith(
        'p1',
        'e1'
      );
    });
  });

  describe('handleRegistrarAcao', () => {
    it('should call registrarAcao service', async () => {
      const job = {
        id: '1',
        data: {
          participanteId: 'p1',
          eventoId: 'e1',
          acaoCategoria: 'TEST',
          entidadeId: 'ent1',
        },
      } as Job;

      await processor.handleRegistrarAcao(job);
      expect(mockService.registrarAcao).toHaveBeenCalledWith(
        'p1',
        'TEST',
        'ent1',
        'e1'
      );
    });
  });
});
