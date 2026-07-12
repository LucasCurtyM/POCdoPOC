import { Test, TestingModule } from '@nestjs/testing';
import { ConexoesService } from './conexoes.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Participante } from '../../core/entities/participante/participante.entity';
import { ParticipanteConexoes } from '../../core/entities/participante/participante-conexoes.entity';
import { ParticipanteConexoesStatus } from '../../core/entities/participante/participante-conexoes-status.entity';
import { ParticipanteService } from '../participante/participante.service';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { BadRequestException } from '@nestjs/common';
import { EnviarSolicitacaoConexaoDTO } from './dto/enviar-solicitatao-conexao.dto';
import { ParticipanteConexoesStatusEnum } from 'src/core/enum/participante-conexoes-status.enum';
import { ResponderSolicitacaoConexaoDTO } from './dto/responder-solicitacao-conexao.dto';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

describe('ConexoesService', () => {
  let service: ConexoesService;
  let mockParticipanteRepository: any;
  let mockParticipanteConexoesRepository: any;
  let mockParticipanteConexoesStatusRepository: any;
  let mockParticipanteService: any;
  let mockCryptoService: any;
  let mockAppI18nService: any;

  beforeEach(async () => {
    mockParticipanteRepository = {
      findOneBy: jest.fn(),
    };
    mockParticipanteConexoesRepository = {
      findOne: jest.fn(),
      findOneBy: jest.fn(),
      save: jest.fn(),
      find: jest.fn(),
    };
    mockParticipanteConexoesStatusRepository = {
      findOneBy: jest.fn(),
    };
    mockParticipanteService = {
      obtemPerfilParticipante: jest.fn(),
    };
    mockCryptoService = {
      criptografaMaoDupla: jest.fn().mockImplementation((val) => `encrypted_${val}`),
      descriptografaMaoDupla: jest.fn().mockImplementation((val) => val.replace('encrypted_', '')),
    };
    mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };



    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ConexoesService,
        { provide: getRepositoryToken(Participante), useValue: mockParticipanteRepository },
        { provide: getRepositoryToken(ParticipanteConexoes), useValue: mockParticipanteConexoesRepository },
        { provide: getRepositoryToken(ParticipanteConexoesStatus), useValue: mockParticipanteConexoesStatusRepository },
        { provide: ParticipanteService, useValue: mockParticipanteService },
        { provide: CryptoService, useValue: mockCryptoService },
        { provide: AppI18nService, useValue: mockAppI18nService },
      ],
    }).compile();

    service = module.get<ConexoesService>(ConexoesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('enviarSolicitacaoConexao', () => {
    it('deve lançar exceção se o participante destinatário não existir', async () => {
      mockParticipanteRepository.findOneBy.mockResolvedValue(null);
      const dto: EnviarSolicitacaoConexaoDTO = { email: 'dest@test.com' };
      const remetente = { id: 'remetente1' } as Participante;

      await expect(service.enviarSolicitacaoConexao(remetente, dto)).rejects.toThrow(BadRequestException);
    });

    it('deve lançar exceção se tentar enviar para si mesmo', async () => {
      mockParticipanteRepository.findOneBy.mockResolvedValue({ id: 'remetente1' });
      const dto: EnviarSolicitacaoConexaoDTO = { email: 'me@test.com' };
      const remetente = { id: 'remetente1' } as Participante;

      await expect(service.enviarSolicitacaoConexao(remetente, dto)).rejects.toThrow(BadRequestException);
    });

    it('deve criar uma nova solicitação se não houver conexão existente', async () => {
      mockParticipanteRepository.findOneBy.mockResolvedValue({ id: 'destinatario1' });
      mockParticipanteConexoesRepository.findOne.mockResolvedValue(null);
      mockParticipanteConexoesStatusRepository.findOneBy.mockResolvedValue({ id: 's1', nome: ParticipanteConexoesStatusEnum.PENDENTE });

      const dto: EnviarSolicitacaoConexaoDTO = { email: 'dest@test.com' };
      const remetente = { id: 'remetente1' } as Participante;

      const result = await service.enviarSolicitacaoConexao(remetente, dto);

      expect(mockParticipanteConexoesRepository.save).toHaveBeenCalled();
      expect(result).toBe('mobile.CONEXOES.SOLICITACAO_ENVIADA_SUCESSO');
    });

    // --- GAP COVERAGE: lidaConexaoRecebidaExistente ---
    it('deve lançar erro se já for contato (conexão recebida já existe e é ACEITO)', async () => {
      mockParticipanteRepository.findOneBy.mockResolvedValue({ id: 'dest1' });

      const existingConnection = {
        id: 'c1',
        remetenteId: 'dest1',
        destinatarioId: 'remetente1',
        status: { nome: ParticipanteConexoesStatusEnum.ACEITO }
      };
      mockParticipanteConexoesRepository.findOne.mockResolvedValueOnce(existingConnection); // reverse search hit

      const dto = { email: 'dest@test.com' };
      const remetente = { id: 'remetente1' } as Participante;

      await expect(service.enviarSolicitacaoConexao(remetente, dto)).rejects.toThrow(BadRequestException);
    });

    it('deve aceitar automaticamente (match) se já houver solicitação PENDENTE vinda do destinatário', async () => {
      mockParticipanteRepository.findOneBy.mockResolvedValue({ id: 'destmatario1' });
      const existingConnection = {
        id: 'c1',
        remetenteId: 'destinatario1',
        destinatarioId: 'remetente1',
        status: { nome: ParticipanteConexoesStatusEnum.PENDENTE }
      };
      // Reverse check (conexaoRecebidaExistente)
      mockParticipanteConexoesRepository.findOne.mockResolvedValueOnce(existingConnection);
      mockParticipanteConexoesStatusRepository.findOneBy.mockResolvedValue({ id: 's_aceito', nome: ParticipanteConexoesStatusEnum.ACEITO });

      const dto = { email: 'dest@test.com' };
      const result = await service.enviarSolicitacaoConexao({ id: 'remetente1' } as Participante, dto);

      expect(result).toBe('mobile.CONEXOES.SOLICITACAO_ACEITA');
      expect(mockParticipanteConexoesRepository.save).toHaveBeenCalledWith(expect.objectContaining({
        id: 'c1',
        status: expect.objectContaining({ nome: ParticipanteConexoesStatusEnum.ACEITO })
      }));
    });

    it('deve reativar/atualizar solicitação invertida se status não for PENDENTE nem ACEITO (ex: recusado antes)', async () => {
      mockParticipanteRepository.findOneBy.mockResolvedValue({ id: 'destin' });
      const existingConnection = {
        id: 'c1',
        remetenteId: 'destin',
        destinatarioId: 'remetente1',
        status: { nome: 'RECUSADO' } // Status qualquer diferente de pendente/aceito
      };
      mockParticipanteConexoesRepository.findOne.mockResolvedValueOnce(existingConnection);
      mockParticipanteConexoesStatusRepository.findOneBy.mockResolvedValue({ id: 's_pendente', nome: ParticipanteConexoesStatusEnum.PENDENTE });

      const dto = { email: 'dest@test.com' };
      // autor da solicitação atual é 'remetente1', mas a connection era de 'destin' para 'remetente1'
      // deve inverter remetente/destinatario e setar pendente
      const result = await service.enviarSolicitacaoConexao({ id: 'remetente1' } as Participante, dto);

      expect(mockParticipanteConexoesRepository.save).toHaveBeenCalledWith(expect.objectContaining({
        id: 'c1',
        remetenteId: 'remetente1', // Inverted
        destinatarioId: 'destin',  // Inverted
        status: expect.objectContaining({ nome: ParticipanteConexoesStatusEnum.PENDENTE })
      }));
      expect(result).toBe('mobile.CONEXOES.SOLICITACAO_ENVIADA_SUCESSO');
    });

    // --- GAP COVERAGE: lidaConexaoEnviadaExistente ---
    it('deve lançar erro se já enviou solicitação e ela foi ACEITA (conexão enviada existente)', async () => {
      mockParticipanteRepository.findOneBy.mockResolvedValue({ id: 'dest' });
      mockParticipanteConexoesRepository.findOne
        .mockResolvedValueOnce(null) // received not found
        .mockResolvedValueOnce({ // sent found
          id: 'cSent',
          remetenteId: 'remetente1',
          destinatarioId: 'dest',
          status: { nome: ParticipanteConexoesStatusEnum.ACEITO }
        });

      const dto = { email: 'dest@test.com' };
      await expect(service.enviarSolicitacaoConexao({ id: 'remetente1' } as Participante, dto))
        .rejects.toThrow(BadRequestException);
    });

    it('deve lançar erro se já existe uma solicitação PENDENTE enviada por você', async () => {
      mockParticipanteRepository.findOneBy.mockResolvedValue({ id: 'dest' });
      mockParticipanteConexoesRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          id: 'cSent',
          remetenteId: 'remetente1',
          destinatarioId: 'dest',
          status: { nome: ParticipanteConexoesStatusEnum.PENDENTE }
        });

      const dto = { email: 'dest@test.com' };
      await expect(service.enviarSolicitacaoConexao({ id: 'remetente1' } as Participante, dto))
        .rejects.toThrow(BadRequestException);
    });

    it('deve reenviar solicitação se ela existia mas estava RECUSADA/Outra', async () => {
      mockParticipanteRepository.findOneBy.mockResolvedValue({ id: 'dest' });
      const existingSent = {
        id: 'cSent',
        remetenteId: 'remetente1',
        destinatarioId: 'dest',
        status: { nome: 'RECUSADO' }
      };
      mockParticipanteConexoesRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(existingSent);

      mockParticipanteConexoesStatusRepository.findOneBy.mockResolvedValue({ id: 's_pendente' });

      const dto = { email: 'dest@test.com' };
      const result = await service.enviarSolicitacaoConexao({ id: 'remetente1' } as Participante, dto);

      expect(result).toBe('mobile.CONEXOES.SOLICITACAO_ENVIADA_SUCESSO');
      expect(mockParticipanteConexoesRepository.save).toHaveBeenCalledWith(expect.objectContaining({
        id: 'cSent',
        statusId: 's_pendente'
      }));
    });
  });

  describe('responderSolicitacaoConexao', () => {
    it('deve atualizar o status da solicitação', async () => {
      mockParticipanteConexoesRepository.findOneBy.mockResolvedValue({ id: 'c1' });
      mockParticipanteConexoesStatusRepository.findOneBy.mockResolvedValue({ id: 's2', nome: ParticipanteConexoesStatusEnum.ACEITO });

      const dto: ResponderSolicitacaoConexaoDTO = { id: 'c1', status: ParticipanteConexoesStatusEnum.ACEITO };
      const remetente = { id: 'remetente1' } as Participante;

      const result = await service.responderSolicitacaoConexao(remetente, dto);

      expect(mockParticipanteConexoesRepository.save).toHaveBeenCalled();
      expect(result).toBe('mobile.CONEXOES.SOLICITACAO_ATUALIZADA');
    });

    it('deve lançar exceção se solicitação ou status não forem encontrados', async () => {
      mockParticipanteConexoesRepository.findOneBy.mockResolvedValue(null);
      mockParticipanteConexoesStatusRepository.findOneBy.mockResolvedValue(null);

      const dto: ResponderSolicitacaoConexaoDTO = { id: 'c1', status: ParticipanteConexoesStatusEnum.ACEITO };
      const remetente = { id: 'remetente1' } as Participante;

      await expect(service.responderSolicitacaoConexao(remetente, dto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('getConexoes', () => {
    it('deve retornar as conexões formatadas corretamente e lidar com campos opcionais nulos', async () => {
      const participante = { id: 'p1', dados: { email: 'encrypted_myemail', nome: 'encrypted_MyName' } } as Participante;

      mockParticipanteService.obtemPerfilParticipante.mockResolvedValue({
        dados: { nome: 'MyName', email: 'myemail' }
      });

      // Partial data to test optional field logic
      mockParticipanteConexoesRepository.find
        .mockResolvedValueOnce([
          {
            id: 'c1',
            remetenteId: 'p1',
            destinatarioId: 'p2',
            status: { nome: ParticipanteConexoesStatusEnum.PENDENTE },
            destinatario: {
              dados: {
                nome: 'encrypted_P2',
                email: 'encrypted_p2@test.com',
                // Nullable fields missing or null
                linkedin: null, instagram: null, lattes: null, telefone: null
              }
            }
          }
        ])
        .mockResolvedValueOnce([
          {
            id: 'c2',
            remetenteId: 'p3',
            destinatarioId: 'p1',
            status: { nome: ParticipanteConexoesStatusEnum.ACEITO },
            remetente: {
              dados: {
                nome: 'encrypted_P3',
                email: 'encrypted_p3@test.com',
                // Nullable fields present
                linkedin: 'encrypted_link', instagram: 'encrypted_insta'
              }
            }
          }
        ]);

      const result = await service.getConexoes(participante);

      expect(result.solicitacoesEnviadas).toHaveLength(1);
      expect(result.conexoes).toHaveLength(1);

      // Test decrypted optional fields handling
      expect(result.conexoes[0].remetente.dados.linkedin).toBe('link');
      expect(result.solicitacoesEnviadas[0].destinatario.dados.linkedin).toBeUndefined();
    });
  });
});
