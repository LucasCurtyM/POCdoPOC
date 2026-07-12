import { Test, TestingModule } from '@nestjs/testing';
import { GamificacaoService } from './gamificacao.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Gamificacao } from '../../../core/entities/gamificacao/gamificacao.entity';
import { MissaoParticipante } from '../../../core/entities/gamificacao/missao-participante.entity';
import { Missao } from '../../../core/entities/gamificacao/missao.entity';
import { MissaoCategoria } from '../../../core/entities/gamificacao/missao-categoria.entity';
import { Evento } from '../../../core/entities/evento/evento.entity';
import { NumeroSorteio } from '../../../core/entities/gamificacao/numero-sorteio.entity';
import { ParticipanteAcoes } from '../../../core/entities/gamificacao/participante-acoes.entity';
import { ParticipanteAcoesCategoria } from '../../../core/entities/gamificacao/participante-acoes-categoria.entity';
import { Participante } from '../../../core/entities/participante/participante.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AppI18nService } from '../../i18n/app-i18n.service';
import { ParticipanteAcaoCategoriaEnum } from '../../enum/participante-acao-categoria.enum';
import { MissaoCategoriaEnum } from '../../enum/missao-categoria.enum';

describe('GamificacaoService - Reproduction', () => {
  let service: GamificacaoService;
  let missaoParticipanteRepo: any;
  let participanteAcoesRepo: any;
  let eventoRepo: any;
  let sorteioRepo: any;

  beforeEach(async () => {
    missaoParticipanteRepo = {
      find: jest.fn(),
      save: jest.fn(),
      count: jest.fn(),
    };
    participanteAcoesRepo = {
      find: jest.fn(),
      save: jest.fn(),
    };
    eventoRepo = {
      findOne: jest.fn(),
    };
    sorteioRepo = {
      findOneBy: jest.fn(),
    };

    const mockManager = {
        findOne: jest.fn(),
        getRepository: jest.fn((entity) => {
            if (entity === MissaoParticipante) return missaoParticipanteRepo;
            if (entity === ParticipanteAcoes) return participanteAcoesRepo;
            if (entity === Evento) return eventoRepo;
            if (entity === NumeroSorteio) return sorteioRepo;
            return {
                save: jest.fn(),
                find: jest.fn(),
            }
        })
    };
    // Mock successful lock acquisition
    mockManager.findOne.mockResolvedValue({ id: 'p1' });

    const mockDataSource = {
        transaction: jest.fn(async (cb) => {
            return await cb(mockManager);
        })
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GamificacaoService,
        {
          provide: DataSource, 
          useValue: mockDataSource
        },
        {
            provide: getRepositoryToken(Gamificacao),
            useValue: {}
        },
        {
          provide: getRepositoryToken(MissaoParticipante),
          useValue: missaoParticipanteRepo,
        },
        {
            provide: getRepositoryToken(Missao),
            useValue: {}
        },
        {
            provide: getRepositoryToken(MissaoCategoria),
            useValue: {}
        },
        {
          provide: getRepositoryToken(Evento),
          useValue: eventoRepo,
        },
        {
          provide: getRepositoryToken(NumeroSorteio),
          useValue: sorteioRepo,
        },
        {
          provide: getRepositoryToken(ParticipanteAcoes),
          useValue: participanteAcoesRepo,
        },
        {
            provide: getRepositoryToken(ParticipanteAcoesCategoria),
            useValue: {}
        },
        {
          provide: getRepositoryToken(Participante),
          useValue: { findOneBy: jest.fn() },
        },
        {
            provide: EventEmitter2,
            useValue: { emit: jest.fn() }
        },
        {
            provide: AppI18nService,
            useValue: { t: jest.fn() }
        },
      ],
    }).compile();

    service = module.get<GamificacaoService>(GamificacaoService);
  });

  it('SHOULD REPRODUCE ISSUE: 2 actions in batch should result in 1 progress increment (current bug)', async () => {
    // Setup
    const eventoId = 'e1';
    const participanteId = 'p1';

    eventoRepo.findOne.mockResolvedValue({
      id: eventoId,
      gamificacoes: [{ id: 'g1' }],
    });
    sorteioRepo.findOneBy.mockResolvedValue(null);
    missaoParticipanteRepo.count.mockResolvedValue(1);

    // Mock 1 incomplete mission (Progress 0, Goal 5)
    const mockMissaoParticipante = {
      id: 'mp1',
      progresso: 0,
      concluida: false,
      missao: {
        id: 'm1',
        n: 10,
        missaoCategoria: { nome: MissaoCategoriaEnum.ComentarEvento, id: 'cat1' },
         gamificacao: { eventoId }
      },
    };
    missaoParticipanteRepo.find.mockResolvedValue([mockMissaoParticipante]);

    // Mock 8 pending actions (Comments)
    const mockAcoes = Array(8).fill(null).map((_, i) => ({
      id: `a${i}`,
      participanteAcoesCategoria: { nome: ParticipanteAcaoCategoriaEnum.ComentarEvento },
      checked: false,
    }));
    participanteAcoesRepo.find.mockResolvedValue(mockAcoes);
    
    // Stub save to capture results
    missaoParticipanteRepo.save.mockImplementation((entity) => Promise.resolve(entity));
    participanteAcoesRepo.save.mockImplementation((entity) => Promise.resolve(entity));

    // Execute
    await service.atualizarProgressoMissao(participanteId, eventoId);

    // Assert Logic
    expect(missaoParticipanteRepo.save).toHaveBeenCalled();
    const saveCall = missaoParticipanteRepo.save.mock.calls[0][0];
    
    // Mission Goal is 10 (updated in mock), so we expect 8 progress.
    console.log('Progress Saved:', saveCall.progresso);
    expect(saveCall.progresso).toBe(8);
  });
});
