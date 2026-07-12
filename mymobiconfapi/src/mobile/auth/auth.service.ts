import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { LoginDTO } from './dto/login.dto';
import { CadastroDTO } from './dto/cadastro.dto';
import { ParticipanteService } from '../../mobile/participante/participante.service';
import { CryptoService } from '../../core/modules/crypto/crypto.service';
import { CriarParticipanteDTO } from '../../mobile/participante/dto/criar-participante.dto';
import { JwtService } from '@nestjs/jwt';
import { RequestPasswordDTO } from './dto/request-password.dto';
import { UpdatePasswordDTO } from './dto/update-password.dto';
import { TokenRecuperacaoSenha } from 'src/core/entities/recuperacao/token-recuperacao-senha.entity';
import { InjectRepository } from '@nestjs/typeorm/dist/common';
import { Repository } from 'typeorm';
import { ParticipanteDados } from 'src/core/entities/participante/participante-dados.entity';
import { EmailService } from 'src/core/modules/nodemailer/mailer.service';
import { gerarCorpoEmail, gerarTextoSimplesEmail } from 'src/core/modules/nodemailer/strategies/recuperacao-senha-email.strategy';
import { ExcluirContaDTO } from './dto/excluir-conta.dto';
import { Participante } from 'src/core/entities/participante/participante.entity';
import imagesImports from 'src/core/image/imagensImports';


@Injectable()
export class AuthService {
  constructor(
    private participanteService: ParticipanteService,
    private emailService: EmailService,
    private jwtService: JwtService,
    private cryptoService: CryptoService,
    @InjectRepository(TokenRecuperacaoSenha)
    private readonly resetTokenRepository: Repository<TokenRecuperacaoSenha>,
    @InjectRepository(ParticipanteDados)
    private readonly participanteDadosRepository: Repository<ParticipanteDados>,
    @InjectRepository(Participante)
    private readonly participanteRepository: Repository<Participante>,
    private readonly appI18n: AppI18nService
  ) { }

  async login(body: LoginDTO) {
    const emailCriptografado = this.cryptoService.criptografaMaoDupla(
      body.email.toLowerCase()
    );
    const senhaCriptografada = this.cryptoService.criptografaMaoUnica(
      body.senha
    );

    const participante =
      await this.participanteService.findByEmail(emailCriptografado);

    if (
      !participante ||
      !participante.dados ||
      participante.dados?.senha !== senhaCriptografada
    ) {
      throw new UnauthorizedException(
        this.appI18n.t('mobile.AUTH.CREDENCIAIS_INVALIDAS')
      );
    }

    const payload = { sub: participante.id };

    return {
      access_token: this.jwtService.sign(payload, { expiresIn: '1d' }),
      refresh_token: this.jwtService.sign(payload, { expiresIn: '3d' }),
    };
  }

  refreshToken(oldRefreshToken: string) {
    const decoded = this.jwtService.decode(oldRefreshToken) as {
      sub: string;
    };

    if (!decoded) {
      throw new UnauthorizedException(
        this.appI18n.t('mobile.AUTH.REFRESH_TOKEN_INVALIDO')
      );
    }

    this.validateRefreshToken(oldRefreshToken);

    const newPayload = {
      sub: decoded.sub,
    };

    return {
      access_token: this.jwtService.sign(newPayload, { expiresIn: '1d' }),
      refresh_token: this.jwtService.sign(newPayload, { expiresIn: '3d' }),
    };
  }

  validateRefreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken);
      return payload;
    } catch (error) {
      throw new UnauthorizedException(
        this.appI18n.t('mobile.AUTH.FACA_LOGIN_NOVAMENTE')
      );
    }
  }

  async cadastro(body: CadastroDTO) {
    const emailCriptografado = this.cryptoService.criptografaMaoDupla(
      body.email.toLowerCase()
    );

    const participante =
      await this.participanteService.findByEmail(emailCriptografado);

    if (participante) {
      throw new BadRequestException(
        this.appI18n.t('mobile.AUTH.PARTICIPANTE_JA_CADASTRADO')
      );
    }

    const novoParticipanteDTO = new CriarParticipanteDTO({
      nome: this.cryptoService.criptografaMaoDupla(body.nome),
      email: emailCriptografado,
      senha: this.cryptoService.criptografaMaoUnica(body.senha),
    });

    await this.participanteService.create(novoParticipanteDTO);

    return await this.login({
      email: body.email,
      senha: body.senha,
    });
  }

  async excluirConta(body: ExcluirContaDTO) {
    const emailCriptografado = this.cryptoService.criptografaMaoDupla(
      body.email.toLowerCase()
    );

    const participante =
      await this.participanteService.findByEmail(emailCriptografado);

    if (!participante) {
      throw new BadRequestException(
        this.appI18n.t('mobile.AUTH.PARTICIPANTE_NAO_ENCONTRADO')
      );
    }

    const senhaCriptografada = this.cryptoService.criptografaMaoUnica(
      body.senha
    );

    if (participante.dados.senha !== senhaCriptografada) {
      throw new UnauthorizedException(
        this.appI18n.t('mobile.AUTH.SENHA_INCORRETA')
      );
    }

    await this.participanteDadosRepository.delete({
      id: participante.dados.id,
    });

    await this.participanteRepository.softDelete({ id: participante.id });

    return {
      message: this.appI18n.t('mobile.AUTH.CONTA_EXCLUIDA_SUCESSO'),
    };
  }

  private generateResetToken() {
    const token = Math.floor(10000 + Math.random() * 90000).toString();
    return token;
  }

  private async createToken(
    participanteId: string
  ): Promise<TokenRecuperacaoSenha> {
    let token: string;
    let tokenAtivoExistente: TokenRecuperacaoSenha;

    do {
      token = this.generateResetToken();

      tokenAtivoExistente = await this.resetTokenRepository.findOne({
        where: { token, ativo: true },
      });
    } while (tokenAtivoExistente);

    const novoToken = await this.resetTokenRepository.save({
      token,
      ativo: true,
      participanteId,
    });

    return novoToken;
  }

  async requestNewPassword(body: RequestPasswordDTO) {
    const emailCriptografado = this.cryptoService.criptografaMaoDupla(
      body.email.toLowerCase()
    );

    const participante =
      await this.participanteService.findByEmail(emailCriptografado);

    if (!participante) {
      throw new BadRequestException(
        this.appI18n.t('mobile.AUTH.PARTICIPANTE_NAO_CADASTRADO')
      );
    }

    const tokensExistentes = await this.resetTokenRepository.findBy({
      participanteId: participante.id,
    });

    await Promise.all(
      tokensExistentes.map((token) =>
        this.resetTokenRepository.save({ ...token, ativo: false })
      )
    );

    const token = await this.createToken(participante.id);

    const tituloRecuperacao = this.appI18n.t('mobile.AUTH.EMAIL_RECUPERACAO_TITULO');

    const olaNome = this.appI18n.t('mobile.AUTH.EMAIL_RECUPERACAO_OLA', {
      args: {
        nome: this.cryptoService.descriptografaMaoDupla(participante.dados.nome),
      },
    });

    const corpoRecuperacao = this.appI18n.t('mobile.AUTH.EMAIL_RECUPERACAO_CORPO');

    const validadeRecuperacao = this.appI18n.t('mobile.AUTH.EMAIL_RECUPERACAO_VALIDADE');

    const segurancaRecuperacao = this.appI18n.t('mobile.AUTH.EMAIL_RECUPERACAO_SEGURANCA');

    const naoSolicitouRecuperacao = this.appI18n.t('mobile.AUTH.EMAIL_RECUPERACAO_NAO_SOLICITOU');

    const direitosRecuperacao = this.appI18n.t('mobile.AUTH.EMAIL_RECUPERACAO_DIREITOS');

    const automaticoRecuperacao = this.appI18n.t('mobile.AUTH.EMAIL_RECUPERACAO_AUTOMATICO');

    const mensagem = gerarCorpoEmail({
      titulo: tituloRecuperacao,
      saudacao: olaNome,
      mensagemCorpo: corpoRecuperacao,
      token: token.token,
      codigoVerificacaoRotulo: this.appI18n.t('mobile.AUTH.CODIGO_VERIFICACAO'),
      validadeInstrucao: validadeRecuperacao,
      segurancaAviso: segurancaRecuperacao,
      naoSolicitouAviso: naoSolicitouRecuperacao,
      direitosReservados: direitosRecuperacao,
      emailAutomatico: automaticoRecuperacao,
    });

    const mensagemTexto = gerarTextoSimplesEmail({
      titulo: tituloRecuperacao,
      saudacao: olaNome,
      mensagemCorpo: corpoRecuperacao,
      token: token.token,
      codigoVerificacaoRotulo: this.appI18n.t('mobile.AUTH.CODIGO_VERIFICACAO'),
      validadeInstrucao: validadeRecuperacao,
      segurancaAviso: segurancaRecuperacao,
      naoSolicitouAviso: naoSolicitouRecuperacao,
      direitosReservados: direitosRecuperacao,
      emailAutomatico: automaticoRecuperacao,
    });

    const logoPath = imagesImports.logoHorizAzul;

    // Substitua o e-mail abaixo pelo e-mail de suporte real de vocês
    const listUnsubscribeUrl = 'mailto:suporte@mymobiconf.com';

    await this.emailService.enviarEmail(
      body.email.toLowerCase(),
      this.appI18n.t('mobile.AUTH.EMAIL_RECUPERACAO_ASSUNTO'),
      mensagem,
      [
        {
          filename: 'logo.png',
          path: logoPath,
          cid: 'logo',
        },
      ],
      mensagemTexto,
      listUnsubscribeUrl
    );

    return this.appI18n.t('mobile.AUTH.TOKEN_ENVIADO_SUCESSO');
  }

  async updatePassword(body: UpdatePasswordDTO) {
    const { token } = body;

    const tokenSalvo = await this.resetTokenRepository.findOneBy({
      token,
      ativo: true,
    });

    if (!tokenSalvo) {
      throw new BadRequestException(
        this.appI18n.t('mobile.AUTH.TOKEN_INCORRETO')
      );
    }

    const participanteDados = await this.participanteDadosRepository.findOneBy({
      participanteId: tokenSalvo.participanteId,
    });

    if (!participanteDados) {
      throw new BadRequestException(
        this.appI18n.t('mobile.AUTH.PARTICIPANTE_NAO_CADASTRADO')
      );
    }

    await this.participanteDadosRepository.save({
      ...participanteDados,
      senha: this.cryptoService.criptografaMaoUnica(body.senha),
    });

    return this.appI18n.t('mobile.AUTH.SENHA_MODIFICADA_SUCESSO');
  }
}
