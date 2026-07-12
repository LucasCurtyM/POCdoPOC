import { Test, TestingModule } from '@nestjs/testing';
import { ComentariosService } from './comentarios.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Atividade } from '../../core/entities/atividade/atividade.entity';
import { AtividadeComentarios } from '../../core/entities/atividade/atividade-comentarios.entity';
import { AtividadeComentarioRelevancia } from '../../core/entities/atividade/atividade-comentario-relevancia.entity';
import { Evento } from '../../core/entities/evento/evento.entity';
import { EventoComentarios } from '../../core/entities/evento/evento-comentarios.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BadRequestException } from '@nestjs/common';
import { CriarAtividadeComentarioDto } from './dto/criar-atividade-comentario.dto';
import { CriarEventoComentarioDto } from './dto/criar-evento-comentarios.dto';
import { UpdateEventoComentarioDto } from './dto/atualizar-evento-comentarios.dto';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

describe('ComentariosService', () => {
  let service: ComentariosService;
  let mockAtividadeRepository: any;
  let mockAtividadeComentariosRepository: any;
  let mockAtividadeComentarioRelevanciaRepository: any;
  let mockEventoRepository: any;
  let mockEventoComentariosRepository: any;
  let mockCryptoService: any;
  let mockEventEmitter: any;
  let mockAppI18nService: any;

  beforeEach(async () => {
    mockAtividadeRepository = {
      findOne: jest.fn(),
      findOneBy: jest.fn(),
    };
    mockAtividadeComentariosRepository = {
      save: jest.fn(),
      findOne: jest.fn(),
      findAndCount: jest.fn(),
    };
    mockAtividadeComentarioRelevanciaRepository = {
      save: jest.fn(),
      findOne: jest.fn(),
      delete: jest.fn(),
    };
    mockEventoRepository = {
      findOne: jest.fn(),
    };
    mockEventoComentariosRepository = {
      save: jest.fn(),
      findOne: jest.fn(),
      softDelete: jest.fn(),
      find: jest.fn(),
    };
    mockCryptoService = {
      descriptografaMaoDupla: jest.fn().mockImplementation((val) => val),
    };
    mockEventEmitter = {
      emit: jest.fn(),
    };
    mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };



    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ComentariosService,
        { provide: getRepositoryToken(Atividade), useValue: mockAtividadeRepository },
        { provide: getRepositoryToken(AtividadeComentarios), useValue: mockAtividadeComentariosRepository },
        { provide: getRepositoryToken(AtividadeComentarioRelevancia), useValue: mockAtividadeComentarioRelevanciaRepository },
        { provide: getRepositoryToken(Evento), useValue: mockEventoRepository },
        { provide: getRepositoryToken(EventoComentarios), useValue: mockEventoComentariosRepository },
        { provide: CryptoService, useValue: mockCryptoService },
        { provide: EventEmitter2, useValue: mockEventEmitter },
        { provide: AppI18nService, useValue: mockAppI18nService },
      ],
    }).compile();

    service = module.get<ComentariosService>(ComentariosService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('criarComentarioAtividade', () => {
    it('deve criar um comentário com sucesso', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue({ id: 'a1', eventoId: 'e1' });
      mockAtividadeComentariosRepository.save.mockResolvedValue({});

      const dto: CriarAtividadeComentarioDto = { mensagem: 'Legal' } as any;
      const result = await service.criarComentarioAtividade(dto, 'p1', 'a1');

      expect(result).toBe('mobile.COMENTARIOS.CRIADO_SUCESSO');
      expect(mockEventEmitter.emit).toHaveBeenCalled();
    });

    it('deve lançar exceção se atividade não for encontrada', async () => {
      mockAtividadeRepository.findOne.mockResolvedValue(null);
      const dto: CriarAtividadeComentarioDto = { mensagem: 'Legal' } as any;

      await expect(service.criarComentarioAtividade(dto, 'p1', 'a1'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('avaliarComentarioAtividade', () => {
    it('deve adicionar like se não existir', async () => {
      mockAtividadeComentariosRepository.findOne.mockResolvedValue({
        id: 'c1',
        atividade: { id: 'a1', eventoId: 'e1' }
      });
      mockAtividadeComentarioRelevanciaRepository.findOne.mockResolvedValue(null);
      mockAtividadeComentarioRelevanciaRepository.save.mockResolvedValue({});

      const result = await service.avaliarComentarioAtividade('c1', 'p1');

      expect(result).toBe('mobile.COMENTARIOS.LIKE_ADICIONADO');
      expect(mockEventEmitter.emit).toHaveBeenCalled();
    });

    it('deve remover like se já existir', async () => {
      mockAtividadeComentariosRepository.findOne.mockResolvedValue({
        id: 'c1',
        atividade: { id: 'a1', eventoId: 'e1' }
      });
      mockAtividadeComentarioRelevanciaRepository.findOne.mockResolvedValue({ id: 'like1' });
      mockAtividadeComentarioRelevanciaRepository.delete.mockResolvedValue({});

      const result = await service.avaliarComentarioAtividade('c1', 'p1');

      expect(result).toBe('mobile.COMENTARIOS.LIKE_REMOVIDO');
      expect(mockEventEmitter.emit).toHaveBeenCalled();
    });

    it('deve lançar exceção se comentário não existir', async () => {
      mockAtividadeComentariosRepository.findOne.mockResolvedValue(null);

      await expect(service.avaliarComentarioAtividade('c1', 'p1'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('obtemComentariosParticipanteAtividade', () => {
    it('deve retornar comentários paginados', async () => {
      mockAtividadeRepository.findOneBy.mockResolvedValue({ id: 'a1' });
      mockAtividadeComentariosRepository.findAndCount.mockResolvedValue([
        [{
          id: 'c1',
          participante: { id: 'p1', dados: { nome: 'Nome' } },
          likes: []
        }],
        1
      ]);

      const result = await service.obtemComentariosParticipanteAtividade('a1', 'p1', 1, 10);

      expect(result.comentarios).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('deve lançar exceção se página for < 1', async () => {
      await expect(service.obtemComentariosParticipanteAtividade('a1', 'p1', 0, 10))
        .rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se limit for inválido', async () => {
      await expect(service.obtemComentariosParticipanteAtividade('a1', 'p1', 1, 0))
        .rejects.toThrow(BadRequestException);
      await expect(service.obtemComentariosParticipanteAtividade('a1', 'p1', 1, 101))
        .rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se atividade não existir', async () => {
      mockAtividadeRepository.findOneBy.mockResolvedValue(null);

      await expect(service.obtemComentariosParticipanteAtividade('a1', 'p1'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('criarComentarioEvento', () => {
    it('deve criar comentário de evento com sucesso', async () => {
      mockEventoRepository.findOne.mockResolvedValue({ id: 'e1' });
      const savedComment = { id: 'c1', mensagem: 'Top' };
      mockEventoComentariosRepository.save.mockResolvedValue(savedComment);

      const dto: CriarEventoComentarioDto = { mensagem: 'Top' } as any;
      const result = await service.criarComentarioEvento(dto, 'p1', 'e1');

      expect(result).toEqual(savedComment);
      expect(mockEventEmitter.emit).toHaveBeenCalled();
    });

    it('deve lançar exceção se evento não existir', async () => {
      mockEventoRepository.findOne.mockResolvedValue(null);
      const dto: CriarEventoComentarioDto = { mensagem: 'Top' } as any;

      await expect(service.criarComentarioEvento(dto, 'p1', 'e1'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('atualizarComentarioEvento', () => {
    it('deve atualizar comentário com sucesso', async () => {
      mockEventoComentariosRepository.findOne.mockResolvedValue({ id: 'c1' });
      mockEventoComentariosRepository.save.mockResolvedValue({});

      const dto: UpdateEventoComentarioDto = { mensagem: 'Atualizado' } as any;
      const result = await service.atualizarComentarioEvento('c1', dto, 'p1');

      expect(result).toBe('mobile.COMENTARIOS.EDITADO_SUCESSO');
    });

    it('deve lançar exceção se comentário não for encontrado', async () => {
      mockEventoComentariosRepository.findOne.mockResolvedValue(null);
      const dto: UpdateEventoComentarioDto = { mensagem: 'Atualizado' } as any;

      await expect(service.atualizarComentarioEvento('c1', dto, 'p1'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('removerComentarioEvento', () => {
    it('deve remover comentário com sucesso', async () => {
      mockEventoComentariosRepository.findOne.mockResolvedValue({
        id: 'c1',
        evento: { id: 'e1' }
      });
      mockEventoComentariosRepository.softDelete.mockResolvedValue({});

      const result = await service.removerComentarioEvento('c1', 'p1');

      expect(result).toBe('mobile.COMENTARIOS.EXCLUIDO_SUCESSO');
      expect(mockEventEmitter.emit).toHaveBeenCalled();
    });

    it('deve lançar exceção se comentário não for encontrado', async () => {
      mockEventoComentariosRepository.findOne.mockResolvedValue(null);

      await expect(service.removerComentarioEvento('c1', 'p1'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('listarComentariosEvento', () => {
    it('deve retornar lista de comentários', async () => {
      mockEventoComentariosRepository.find.mockResolvedValue([{ id: 'c1', mensagem: 'Teste' }]);

      const result = await service.listarComentariosEvento('p1', 'e1');

      expect(result).toHaveLength(1);
      expect(result[0].mensagem).toBe('Teste');
    });
  });
});
