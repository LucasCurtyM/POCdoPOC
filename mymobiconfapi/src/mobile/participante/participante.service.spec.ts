import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { ParticipanteService } from './participante.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Participante } from '../../core/entities/participante/participante.entity';
import { ParticipanteAreasProfissionaisCategorias } from '../../core/entities/participante/participante-areas-profissionais-categorias.entity';
import { ParticipanteEscolaridadeCategorias } from '../../core/entities/participante/participante-escolaridade-categorias.entity';
import { ParticipanteDados } from '../../core/entities/participante/participante-dados.entity';
import { ParticipanteAvatar } from '../../core/entities/participante/participante-avatar.entity';
import { ParticipanteFCMToken } from '../../core/entities/participante/participante-fcm-token.entity';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import * as fs from 'fs';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

describe('ParticipanteService', () => {
  let service: ParticipanteService;
  let mockParticipanteRepository: any;
  let mockParticipanteAreasProfissionaisRepository: any;
  let mockParticipanteEscolaridadeRepository: any;
  let mockParticipanteDadosRepository: any;
  let mockParticipanteAvatarRepository: any;
  let mockParticipanteFCMRepository: any;
  let mockDataSource: any;
  let mockEventEmitter: any;
  let mockCryptoService: any;
  let mockAppI18nService: any;

  beforeEach(async () => {
    mockParticipanteRepository = {
      create: jest.fn(),
      save: jest.fn(),
      findOneBy: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
    };
    mockParticipanteAreasProfissionaisRepository = { findOneBy: jest.fn() };
    mockParticipanteEscolaridadeRepository = { findOneBy: jest.fn() };
    mockParticipanteDadosRepository = { save: jest.fn() };
    mockParticipanteAvatarRepository = {
      findOne: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
      remove: jest.fn(),
    };
    mockParticipanteFCMRepository = {
      findOneBy: jest.fn(),
      save: jest.fn(),
    };

    mockDataSource = {
      createQueryRunner: jest.fn().mockReturnValue({
        connect: jest.fn(),
        startTransaction: jest.fn(),
        commitTransaction: jest.fn(),
        rollbackTransaction: jest.fn(),
        release: jest.fn(),
        manager: {
          save: jest.fn(),
        },
      }),
    };

    mockEventEmitter = {
      emit: jest.fn(),
    };

    mockCryptoService = {
      criptografaMaoDupla: jest.fn().mockImplementation((t) => t),
      descriptografaMaoDupla: jest.fn().mockImplementation((t) => t),
    };

    mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };



    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ParticipanteService,
        { provide: getRepositoryToken(Participante), useValue: mockParticipanteRepository },
        { provide: getRepositoryToken(ParticipanteAreasProfissionaisCategorias), useValue: mockParticipanteAreasProfissionaisRepository },
        { provide: getRepositoryToken(ParticipanteEscolaridadeCategorias), useValue: mockParticipanteEscolaridadeRepository },
        { provide: getRepositoryToken(ParticipanteDados), useValue: mockParticipanteDadosRepository },
        { provide: getRepositoryToken(ParticipanteAvatar), useValue: mockParticipanteAvatarRepository },
        { provide: getRepositoryToken(ParticipanteFCMToken), useValue: mockParticipanteFCMRepository },
        { provide: DataSource, useValue: mockDataSource },
        { provide: EventEmitter2, useValue: mockEventEmitter },
        { provide: CryptoService, useValue: mockCryptoService },
        { provide: AppI18nService, useValue: mockAppI18nService },
      ],
    }).compile();

    service = module.get<ParticipanteService>(ParticipanteService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('adicionarAvatar', () => {
    it('deve salvar avatar com sucesso', async () => {
      const participante = { id: 'p1', dados: { email: 'test@test.com' } } as unknown as Participante;
      const file = { buffer: Buffer.from('test'), originalname: 'avatar.png' } as any;

      mockParticipanteAvatarRepository.findOne.mockResolvedValue(null);
      mockParticipanteAvatarRepository.save.mockResolvedValue({ url: 'participante/avatar.png' });

      jest.spyOn(fs, 'existsSync').mockReturnValue(false);
      jest.spyOn(fs, 'mkdirSync').mockImplementation(() => undefined);
      jest.spyOn(fs, 'writeFile').mockImplementation(((path, data, cb) => cb(null)) as any);
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      const result = await service.adicionarAvatar(participante, file);

      expect(mockParticipanteAvatarRepository.save).toHaveBeenCalled();
      expect(fs.writeFile).toHaveBeenCalled();
      expect(result).toBe('mobile.PARTICIPANTE.AVATAR_ATUALIZADO');
      consoleSpy.mockRestore();
    });

    it('deve deletar avatar antigo se existir', async () => {
      const participante = { id: 'p1' } as unknown as Participante;
      const file = { buffer: Buffer.from('test'), originalname: 'new.png' } as any;

      mockParticipanteAvatarRepository.findOne.mockResolvedValue({ id: 'old1', url: 'old.png' });
      mockParticipanteAvatarRepository.save.mockResolvedValue({ url: 'participante/new.png' });

      jest.spyOn(fs, 'unlink').mockImplementation(((path, cb) => cb(null)) as any);
      jest.spyOn(fs, 'writeFile').mockImplementation(((path, data, cb) => cb(null)) as any);
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      await service.adicionarAvatar(participante, file);

      expect(fs.unlink).toHaveBeenCalled();
      expect(mockParticipanteAvatarRepository.delete).toHaveBeenCalledWith('old1');
      consoleSpy.mockRestore();
    });
  });

  describe('removeAvatar', () => {
    it('deve remover avatar se existir', async () => {
      const participante = { id: 'p1' };
      mockParticipanteAvatarRepository.findOne.mockResolvedValue({ id: 'a1', url: 'avatar.png' });

      jest.spyOn(fs, 'unlink').mockImplementation((path, cb) => cb(null));
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      const result = await service.removeAvatar(participante as any);

      expect(result).toBe('mobile.PARTICIPANTE.AVATAR_REMOVIDO');
      expect(mockParticipanteAvatarRepository.remove).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('deve retornar mensagem se não houver avatar', async () => {
      const participante = { id: 'p1' };
      mockParticipanteAvatarRepository.findOne.mockResolvedValue(null);

      const result = await service.removeAvatar(participante as any);
      expect(result).toBe('mobile.PARTICIPANTE.SEM_AVATAR');
    });
  });

  describe('saveFCMToken', () => {
    it('deve criar novo token se não existir', async () => {
      mockParticipanteFCMRepository.findOneBy.mockResolvedValue(null);

      const result = await service.saveFCMToken({ id: 'p1' } as any, { token: 'token123' });

      expect(mockParticipanteFCMRepository.save).toHaveBeenCalled();
      expect(result).toBe('mobile.PARTICIPANTE.TOKEN_CADASTRADO');
    });

    it('deve atualizar token se existente for diferente', async () => {
      mockParticipanteFCMRepository.findOneBy.mockResolvedValue({ id: 't1', token: 'oldToken' });

      const result = await service.saveFCMToken({ id: 'p1' } as any, { token: 'newToken' });

      expect(mockParticipanteFCMRepository.save).toHaveBeenCalled();
      expect(result).toBe('mobile.PARTICIPANTE.TOKEN_ATUALIZADO');
    });

    it('deve manter token se for igual', async () => {
      mockParticipanteFCMRepository.findOneBy.mockResolvedValue({ id: 't1', token: 'sameToken' });

      const result = await service.saveFCMToken({ id: 'p1' } as any, { token: 'sameToken' });

      expect(mockParticipanteFCMRepository.save).not.toHaveBeenCalled();
      expect(result).toBe('mobile.PARTICIPANTE.TOKEN_JA_ATUALIZADO');
    });
  });

  describe('findById', () => {
    it('deve encontrar participante por ID', async () => {
      const qbMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ id: 'p1' }),
      };
      mockParticipanteRepository.createQueryBuilder = jest.fn().mockReturnValue(qbMock);

      const res = await service.findById('p1');
      expect(res).toBeDefined();
    });
  });

  describe('create', () => {
    it('deve criar participante com sucesso', async () => {
      const dto = { email: 'new@test.com', nome: 'New User' } as any;
      const participanteMock = new Participante();
      participanteMock.id = 'p1';

      mockDataSource.createQueryRunner().manager.save
        .mockResolvedValueOnce(participanteMock) // save Participante
        .mockResolvedValueOnce({}); // save ParticipanteDados

      const result = await service.create(dto);

      expect(mockDataSource.createQueryRunner().startTransaction).toHaveBeenCalled();
      expect(mockDataSource.createQueryRunner().commitTransaction).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('deve fazer rollback em caso de erro', async () => {
      const dto = { email: 'err@test.com' } as any;
      mockDataSource.createQueryRunner().manager.save.mockRejectedValue(new Error('DB Error'));

      await expect(service.create(dto)).rejects.toThrow('DB Error');
      expect(mockDataSource.createQueryRunner().rollbackTransaction).toHaveBeenCalled();
    });
  });

  describe('findByEmail', () => {
    it('deve encontrar participante por email', async () => {
      const qbMock = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({ id: 'p1' }),
      };
      mockParticipanteRepository.createQueryBuilder = jest.fn().mockReturnValue(qbMock);

      const res = await service.findByEmail('test@test.com');
      expect(res).toBeDefined();
    });
  });

  describe('atualizarPerfilParticipante', () => {
    it('deve atualizar perfil com sucesso', async () => {
      const dto = {
        nome: 'Updated',
        setor: 'S1',
        escolaridade: 'E1',
        estado: 'SP',
        cidade: 'Sao Paulo',
        telefone: '123',
        pais: 'Brasil'
      } as any;
      const participante = {
        id: 'p1',
        dados: { nome: 'Old' }
      } as unknown as Participante;

      mockParticipanteAreasProfissionaisRepository.findOneBy.mockResolvedValue({ id: 's1' });
      mockParticipanteEscolaridadeRepository.findOneBy.mockResolvedValue({ id: 'e1' });
      mockParticipanteDadosRepository.save.mockResolvedValue({ id: 'd1' });

      const result = await service.atualizarPerfilParticipante(dto, participante);

      expect(result).toBe('mobile.PARTICIPANTE.PERFIL_ATUALIZADO');
      expect(mockParticipanteDadosRepository.save).toHaveBeenCalled();
      expect(mockEventEmitter.emit).toHaveBeenCalledWith('acao.participante-perfil', expect.anything());
    });

    it('deve lançar erro se categoria não encontrada', async () => {
      const dto = { setor: 'Invalid', escolaridade: 'E1' } as any;
      mockParticipanteAreasProfissionaisRepository.findOneBy.mockResolvedValue(null);
      mockParticipanteEscolaridadeRepository.findOneBy.mockResolvedValue({ id: 'e1' });

      await expect(service.atualizarPerfilParticipante(dto, { dados: {} } as any))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('completarPerfilParticipante', () => {
    it('deve completar perfil com sucesso (payload completo)', async () => {
      const dto = {
        nome: 'Completed',
        setor: 'S1',
        escolaridade: 'E1',
        estado: 'SP',
        cidade: 'Sao Paulo',
        telefone: '123',
        pais: 'Brasil'
      } as any;
      const participante = {
        id: 'p1',
        dados: { nome: 'Old' }
      } as unknown as Participante;

      mockParticipanteAreasProfissionaisRepository.findOneBy.mockResolvedValue({ id: 's1' });
      mockParticipanteEscolaridadeRepository.findOneBy.mockResolvedValue({ id: 'e1' });
      mockParticipanteDadosRepository.save.mockResolvedValue({ id: 'd1' });

      const result = await service.completarPerfilParticipante(dto, participante);

      expect(result).toBe('mobile.PARTICIPANTE.PERFIL_COMPLETO_ATUALIZADO');
      expect(mockParticipanteDadosRepository.save).toHaveBeenCalled();
      expect(mockEventEmitter.emit).toHaveBeenCalledWith('acao.participante-perfil', expect.anything());
    });

    it('deve lançar erro se categoria não encontrada ao completar perfil', async () => {
      const dto = { setor: 'Invalid', escolaridade: 'E1' } as any;
      mockParticipanteAreasProfissionaisRepository.findOneBy.mockResolvedValue(null);
      mockParticipanteEscolaridadeRepository.findOneBy.mockResolvedValue({ id: 'e1' });

      await expect(service.completarPerfilParticipante(dto, { dados: {} } as any))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('obtemPerfilParticipante', () => {
    it('deve retornar perfil descriptografado', async () => {
      const participante = {
        id: 'p1',
        dados: {
          nome: 'encrypted_Name',
          email: 'email@test.com',
          telefone: 'encrypted_123',
          setor: {},
          escolaridade: {},
          pais: 'encrypted_Brasil'
        }
      } as unknown as Participante;

      mockCryptoService.descriptografaMaoDupla.mockImplementation(val => val.replace('encrypted_', ''));

      const result = await service.obtemPerfilParticipante(participante);

      expect(result.dados.nome).toBe('Name');
      expect(result.dados.telefone).toBe('123');
      expect(result.dados.pais).toBe('Brasil');
    });
  });

  describe('buscarEstadosPorPais', () => {
    it('deve retornar estados para um país válido', async () => {
      const result = await service.buscarEstadosPorPais('BR');
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
      expect(result[0]).toHaveProperty('isoCode');
      expect(result[0]).toHaveProperty('name');
    });

    it('deve retornar opção padrão para país sem estados', async () => {
      const result = await service.buscarEstadosPorPais('XX');
      expect(result).toEqual([
        {
          isoCode: 'NOT_APPLICABLE',
          name: 'mobile.PARTICIPANTE.NAO_APLICAVEL',
        },
      ]);
    });
  });

  describe('buscarCidadesPorEstado', () => {
    it('deve retornar cidades para país e estado válidos', async () => {
      const result = await service.buscarCidadesPorEstado('BR', 'MG');
      expect(result).toBeDefined();
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
      expect(result[0]).toHaveProperty('name');
    });

    it('deve retornar opção padrão para estado sem cidades', async () => {
      const result = await service.buscarCidadesPorEstado('BR', 'XX');
      expect(result).toEqual([
        {
          name: 'mobile.PARTICIPANTE.NAO_APLICAVEL',
        },
      ]);
    });

    it("deve retornar opção padrão se o código do estado for 'NOT_APPLICABLE'", async () => {
      const result = await service.buscarCidadesPorEstado('BR', 'NOT_APPLICABLE');
      expect(result).toEqual([
        {
          name: 'mobile.PARTICIPANTE.NAO_APLICAVEL',
        },
      ]);
    });
  });
});
