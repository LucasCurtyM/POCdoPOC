import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { ParticipanteService } from '../participante/participante.service';
import { EmailService } from '../../core/modules/nodemailer/mailer.service';
import { JwtService } from '@nestjs/jwt';
import { CryptoService } from '../../core/modules/crypto/crypto.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { TokenRecuperacaoSenha } from '../../core/entities/recuperacao/token-recuperacao-senha.entity';
import { ParticipanteDados } from '../../core/entities/participante/participante-dados.entity';
import { Participante } from '../../core/entities/participante/participante.entity';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { LoginDTO } from './dto/login.dto';
import { CadastroDTO } from './dto/cadastro.dto';
import { ExcluirContaDTO } from './dto/excluir-conta.dto';
import { RequestPasswordDTO } from './dto/request-password.dto';
import { UpdatePasswordDTO } from './dto/update-password.dto';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

describe('AuthService', () => {
  let service: AuthService;
  let mockParticipanteService: any;
  let mockEmailService: any;
  let mockJwtService: any;
  let mockCryptoService: any;
  let mockResetTokenRepository: any;
  let mockParticipanteDadosRepository: any;
  let mockParticipanteRepository: any;
  let mockAppI18nService: any;

  beforeEach(async () => {
    mockParticipanteService = {
      findByEmail: jest.fn(),
      create: jest.fn(),
    };

    mockEmailService = {
      enviarEmail: jest.fn(),
    };

    mockJwtService = {
      sign: jest.fn().mockReturnValue('token'),
      decode: jest.fn(),
      verify: jest.fn(),
    };

    mockCryptoService = {
      criptografaMaoDupla: jest.fn(),
      descriptografaMaoDupla: jest.fn(),
      criptografaMaoUnica: jest.fn(),
    };

    mockResetTokenRepository = {
      findOne: jest.fn(),
      findBy: jest.fn(),
      findOneBy: jest.fn(),
      save: jest.fn(),
    };

    mockParticipanteDadosRepository = {
      findOneBy: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    };

    mockParticipanteRepository = {
      softDelete: jest.fn(),
    };

    mockAppI18nService = {
      t: jest.fn().mockImplementation((key) => key),
    };



    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: ParticipanteService,
          useValue: mockParticipanteService,
        },
        {
          provide: EmailService,
          useValue: mockEmailService,
        },
        {
          provide: AppI18nService,
          useValue: mockAppI18nService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: CryptoService,
          useValue: mockCryptoService,
        },
        {
          provide: getRepositoryToken(TokenRecuperacaoSenha),
          useValue: mockResetTokenRepository,
        },
        {
          provide: getRepositoryToken(ParticipanteDados),
          useValue: mockParticipanteDadosRepository,
        },
        {
          provide: getRepositoryToken(Participante),
          useValue: mockParticipanteRepository,
        },
        { provide: AppI18nService, useValue: mockAppI18nService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('refreshToken', () => {
    it('deve lançar exceção se o token for inválido (decodificação nula)', () => {
      mockJwtService.decode.mockReturnValue(null);
      expect(() => service.refreshToken('invalid_token')).toThrow(UnauthorizedException);
    });

    it('deve lançar exceção se a validação do token falhar', () => {
      mockJwtService.decode.mockReturnValue({ sub: '123' });
      mockJwtService.verify.mockImplementation(() => { throw new Error('Invalid'); });

      expect(() => service.refreshToken('expired_token')).toThrow(UnauthorizedException);
    });

    it('deve retornar novos tokens se o refresh token for válido', () => {
      const payload = { sub: '123' };
      mockJwtService.decode.mockReturnValue(payload);
      mockJwtService.verify.mockReturnValue(payload);
      mockJwtService.sign
        .mockReturnValueOnce('new_access_token')
        .mockReturnValueOnce('new_refresh_token');

      const result = service.refreshToken('valid_refresh_token');

      expect(result).toEqual({
        access_token: 'new_access_token',
        refresh_token: 'new_refresh_token',
      });
      expect(mockJwtService.verify).toHaveBeenCalledWith('valid_refresh_token');
    });
  });

  describe('login', () => {
    it('deve lançar exceção se o participante não for encontrado', async () => {
      mockCryptoService.criptografaMaoDupla.mockReturnValue(
        'email_criptografado'
      );
      mockCryptoService.criptografaMaoUnica.mockReturnValue(
        'senha_criptografada'
      );
      mockParticipanteService.findByEmail.mockResolvedValue(null);

      const dto = new LoginDTO();
      dto.email = 'test@example.com';
      dto.senha = 'senha123';

      await expect(service.login(dto)).rejects.toThrow(UnauthorizedException);
    });

    it('deve lançar exceção se a senha estiver incorreta', async () => {
      mockCryptoService.criptografaMaoDupla.mockReturnValue(
        'email_criptografado'
      );
      mockCryptoService.criptografaMaoUnica.mockReturnValue(
        'senha_criptografada'
      );
      mockParticipanteService.findByEmail.mockResolvedValue({
        id: 'participante123',
        dados: { senha: 'outra_senha' },
      });

      const dto = new LoginDTO();
      dto.email = 'test@example.com';
      dto.senha = 'senha123';

      await expect(service.login(dto)).rejects.toThrow(UnauthorizedException);
    });

    it('deve retornar token de acesso para login válido', async () => {
      const participanteMock = {
        id: 'participante123',
        dados: {
          email: 'email_criptografado',
          senha: 'senha_criptografada',
        },
      };

      mockCryptoService.criptografaMaoDupla.mockReturnValue(
        'email_criptografado'
      );
      mockCryptoService.criptografaMaoUnica.mockReturnValue(
        'senha_criptografada'
      );
      mockParticipanteService.findByEmail.mockResolvedValue(participanteMock);
      mockJwtService.sign.mockReturnValue('token123');

      const dto = new LoginDTO();
      dto.email = 'test@example.com';
      dto.senha = 'senha123';

      const result = await service.login(dto);
      expect(result).toHaveProperty('access_token');
      expect(result.access_token).toBe('token123');
    });
  });

  describe('cadastro', () => {
    it('deve lançar exceção se o participante já estiver cadastrado', async () => {
      mockCryptoService.criptografaMaoDupla.mockReturnValue(
        'email_criptografado'
      );
      mockParticipanteService.findByEmail.mockResolvedValue({
        id: 'participante123',
      });

      const dto = new CadastroDTO();
      dto.email = 'test@example.com';
      dto.nome = 'Test User';
      dto.senha = 'senha123';

      await expect(service.cadastro(dto)).rejects.toThrow(BadRequestException);
    });

    it('deve cadastrar um novo participante com sucesso', async () => {
      mockCryptoService.criptografaMaoDupla
        .mockReturnValueOnce('email_criptografado')
        .mockReturnValueOnce('nome_criptografado');
      mockCryptoService.criptografaMaoUnica.mockReturnValue(
        'senha_criptografada'
      );
      mockParticipanteService.findByEmail
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          id: 'p1',
          dados: { senha: 'senha_criptografada' },
        });
      mockParticipanteService.create.mockResolvedValue({});

      const dto = new CadastroDTO();
      dto.email = 'test@example.com';
      dto.nome = 'Test User';
      dto.senha = 'senha123';

      const result = await service.cadastro(dto);
      expect(result).toHaveProperty('access_token');
      expect(result).toHaveProperty('refresh_token');
    });
  });

  describe('excluirConta', () => {
    it('deve lançar exceção se o participante não for encontrado', async () => {
      mockCryptoService.criptografaMaoDupla.mockReturnValue(
        'email_criptografado'
      );
      mockParticipanteService.findByEmail.mockResolvedValue(null);

      const dto = new ExcluirContaDTO();
      dto.email = 'test@example.com';
      dto.senha = 'senha123';

      await expect(service.excluirConta(dto)).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve lançar exceção se a senha estiver incorreta', async () => {
      mockCryptoService.criptografaMaoDupla.mockReturnValue(
        'email_criptografado'
      );
      mockCryptoService.criptografaMaoUnica.mockReturnValue(
        'senha_criptografada'
      );
      mockParticipanteService.findByEmail.mockResolvedValue({
        dados: { senha: 'outra_senha' },
      });

      const dto = new ExcluirContaDTO();
      dto.email = 'test@example.com';
      dto.senha = 'senha123';

      await expect(service.excluirConta(dto)).rejects.toThrow(
        UnauthorizedException
      );
    });

    it('deve excluir a conta com sucesso', async () => {
      const participanteMock = {
        id: 'participante123',
        dados: {
          id: 'dados123',
          senha: 'senha_criptografada',
        },
      };

      mockCryptoService.criptografaMaoDupla.mockReturnValue(
        'email_criptografado'
      );
      mockCryptoService.criptografaMaoUnica.mockReturnValue(
        'senha_criptografada'
      );
      mockParticipanteService.findByEmail.mockResolvedValue(participanteMock);

      const dto = new ExcluirContaDTO();
      dto.email = 'test@example.com';
      dto.senha = 'senha123';

      const result = await service.excluirConta(dto);
      expect(mockParticipanteDadosRepository.delete).toHaveBeenCalled();
      expect(mockParticipanteRepository.softDelete).toHaveBeenCalled();
      expect(result.message).toBe('mobile.AUTH.CONTA_EXCLUIDA_SUCESSO');
    });
  });

  describe('requestNewPassword', () => {
    it('deve lançar exceção se o participante não for encontrado', async () => {
      mockCryptoService.criptografaMaoDupla.mockReturnValue(
        'email_criptografado'
      );
      mockParticipanteService.findByEmail.mockResolvedValue(null);

      const dto = new RequestPasswordDTO();
      dto.email = 'test@example.com';

      await expect(service.requestNewPassword(dto)).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve gerar e enviar token de recuperação com sucesso', async () => {
      const participanteMock = {
        id: 'participante123',
        dados: {
          nome: 'nome_criptografado',
        },
      };

      mockCryptoService.criptografaMaoDupla.mockReturnValue(
        'email_criptografado'
      );
      mockCryptoService.descriptografaMaoDupla.mockReturnValue('Test User');
      mockParticipanteService.findByEmail.mockResolvedValue(participanteMock);
      mockResetTokenRepository.findBy.mockResolvedValue([]);
      mockResetTokenRepository.save.mockResolvedValue({ token: '12345' });
      mockEmailService.enviarEmail.mockResolvedValue({});

      const dto = new RequestPasswordDTO();
      dto.email = 'test@example.com';

      const result = await service.requestNewPassword(dto);
      expect(mockEmailService.enviarEmail).toHaveBeenCalled();
      expect(result).toBe('mobile.AUTH.TOKEN_ENVIADO_SUCESSO');
    });
  });

  describe('updatePassword', () => {
    it('deve lançar exceção se o token for inválido', async () => {
      mockResetTokenRepository.findOneBy.mockResolvedValue(null);

      const dto = new UpdatePasswordDTO();
      dto.token = '12345';
      dto.senha = 'nova_senha123';

      await expect(service.updatePassword(dto)).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve lançar exceção se o participante não for encontrado', async () => {
      mockResetTokenRepository.findOneBy.mockResolvedValue({
        token: '12345',
        participanteId: 'participante123',
      });
      mockParticipanteDadosRepository.findOneBy.mockResolvedValue(null);

      const dto = new UpdatePasswordDTO();
      dto.token = '12345';
      dto.senha = 'nova_senha123';

      await expect(service.updatePassword(dto)).rejects.toThrow(
        BadRequestException
      );
    });

    it('deve atualizar a senha com sucesso', async () => {
      const tokenMock = {
        token: '12345',
        participanteId: 'participante123',
      };
      const participanteDadosMock = {
        id: 'dados123',
        participanteId: 'participante123',
      };

      mockResetTokenRepository.findOneBy.mockResolvedValue(tokenMock);
      mockParticipanteDadosRepository.findOneBy.mockResolvedValue(
        participanteDadosMock
      );
      mockCryptoService.criptografaMaoUnica.mockReturnValue(
        'nova_senha_criptografada'
      );
      mockParticipanteDadosRepository.save.mockResolvedValue({});

      const dto = new UpdatePasswordDTO();
      dto.token = '12345';
      dto.senha = 'nova_senha123';

      const result = await service.updatePassword(dto);
      expect(mockParticipanteDadosRepository.save).toHaveBeenCalled();
      expect(result).toBe('mobile.AUTH.SENHA_MODIFICADA_SUCESSO');
    });
  });
});
