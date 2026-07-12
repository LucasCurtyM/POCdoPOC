import { Test, TestingModule } from '@nestjs/testing';
import { GamificacaoListener } from './gamificacao.listener';
import { getQueueToken } from '@nestjs/bull';
import { EventEmitter2 } from '@nestjs/event-emitter';

describe('GamificacaoListener', () => {
  let listener: GamificacaoListener;
  let queueMock: { add: jest.Mock };

  beforeEach(async () => {
    queueMock = {
      add: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GamificacaoListener,
        {
          provide: getQueueToken('gamificacao'),
          useValue: queueMock,
        },
        EventEmitter2,
      ],
    }).compile();

    listener = module.get<GamificacaoListener>(GamificacaoListener);
  });

  it('should be defined', () => {
    expect(listener).toBeDefined();
  });

  it('should add "atualizar-progresso" job on acao.registrada event', async () => {
    const payload = { participanteId: '123', eventoId: '456' };
    await listener.handleAcaoRegistradaEvent(payload);
    expect(queueMock.add).toHaveBeenCalledWith(
      'atualizar-progresso',
      payload,
      expect.any(Object)
    );
  });

  it('should add "registrar-acao" job on acao.participante event', async () => {
    const payload = {
      participanteId: '123',
      eventoId: '456',
      acaoCategoria: 'TEST' as any,
      entidadeId: '789',
    };
    await listener.handleAcaoParticipanteEvent(payload);
    expect(queueMock.add).toHaveBeenCalledWith(
      'registrar-acao',
      payload,
      expect.any(Object)
    );
  });
});
