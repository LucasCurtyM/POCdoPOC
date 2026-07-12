import { Injectable, UnauthorizedException, NotFoundException, BadRequestException } from '@nestjs/common';
import { CryptoService } from '../../core/modules/crypto/crypto.service';
import { JwtService } from '@nestjs/jwt';
import { CadastroClienteDTO } from './dto/cadastro-cliente.dto';
import { OrganizadorRolesEnum } from 'src/core/enum/cliente-organizador-roles.enum';
import { LoginClienteDTO } from './dto/login-cliente.dto';
import { OrganizadoresService } from '../organizadores/organizadores.service';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { WebRequestPasswordDTO } from 'src/web/auth/dto/request-password.dto';
import { WebUpdatePasswordDTO } from 'src/web/auth/dto/update-password.dto';
import { TokenRecuperacaoSenhaOrganizador } from 'src/core/entities/recuperacao/token-recuperacao-senha-organizador.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, QueryRunner } from 'typeorm';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { EmailService } from 'src/core/modules/nodemailer/mailer.service';
import { gerarCorpoEmail, gerarTextoSimplesEmail } from 'src/core/modules/nodemailer/strategies/recuperacao-senha-email.strategy';
import { gerarCorpoAvisoEmail, gerarTextoSimplesAvisoEmail } from 'src/core/modules/nodemailer/strategies/aviso-alteracao-senha-cliente-email.strategy';
import imagesImports from 'src/core/image/imagensImports';

@Injectable()
export class AuthService {
  constructor(
    private organizadoresService: OrganizadoresService,
    private jwtService: JwtService,
    private cryptoService: CryptoService,
    private readonly appI18n: AppI18nService,
    private readonly emailService: EmailService,
    @InjectRepository(TokenRecuperacaoSenhaOrganizador)
    private readonly resetTokenRepository: Repository<TokenRecuperacaoSenhaOrganizador>,
    @InjectRepository(ClienteOrganizadores)
    private readonly organizadorRepository: Repository<ClienteOrganizadores>,
    private readonly dataSource: DataSource,
  ) { }

  async loginCliente(body: LoginClienteDTO) {
    const emailOrganizadorCriptografado =
      this.cryptoService.criptografaMaoDupla(body.emailOrganizador);

    const emailClienteCriptografado = this.cryptoService.criptografaMaoDupla(
      body.emailCliente.toLowerCase()
    );
    const senhaCriptografada = this.cryptoService.criptografaMaoUnica(
      body.senha
    );

    const organizador =
      await this.organizadoresService.findOrganizadorByCliente(
        emailOrganizadorCriptografado,
        emailClienteCriptografado
      );

    if (!organizador || organizador.senha !== senhaCriptografada) {
      throw new UnauthorizedException(
        this.appI18n.t('web.AUTH.CREDENCIAIS_INVALIDAS')
      );
    }

    const payload = { sub: organizador.id, role: organizador.role.nome };

    return {
      access_token: this.jwtService.sign(payload, { expiresIn: '1d' }),
      refresh_token: this.jwtService.sign(payload, { expiresIn: '3d' }),
    };
  }

  refreshToken(oldRefreshToken: string) {
    const decoded = this.jwtService.decode(oldRefreshToken) as {
      sub: string;
      role: string;
    };

    if (!decoded) {
      throw new UnauthorizedException(
        this.appI18n.t('web.AUTH.REFRESH_TOKEN_INVALIDO')
      );
    }

    this.validateRefreshToken(oldRefreshToken);

    const newPayload = {
      sub: decoded.sub,
      role: decoded.role,
    };

    return {
      access_token: this.jwtService.sign(newPayload, { expiresIn: '1d' }),
      refresh_token: this.jwtService.sign(newPayload, { expiresIn: '2d' }),
    };
  }

  validateRefreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken);
      return payload;
    } catch (error) {
      throw new UnauthorizedException(
        this.appI18n.t('web.AUTH.FACA_LOGIN_NOVAMENTE')
      );
    }
  }

  async cadastroCliente(body: CadastroClienteDTO) {
    const [
      emailClienteCriptografado,
      telefoneClienteCriptografado,
      emailOrganizadorCriptografado,
    ] = await Promise.all([
      this.cryptoService.criptografaMaoDupla(body.email.toLowerCase()),
      this.cryptoService.criptografaMaoDupla(body.telefone),
      this.cryptoService.criptografaMaoDupla(body.emailOrganizador),
    ]);

    const [
      clienteByEmail,
      clienteByTelefone,
      categoriasOrganizador,
    ] = await Promise.all([
      this.organizadoresService.findByEmail(emailClienteCriptografado),
      this.organizadoresService.findByTelefone(telefoneClienteCriptografado),
      this.organizadoresService.getAllOrganizadorRoles(),
    ]);

    if (clienteByEmail) {
      throw new UnauthorizedException(
        this.appI18n.t('web.AUTH.CLIENTE_JA_CADASTRADO')
      );
    }

    if (clienteByTelefone) {
      throw new UnauthorizedException(
        this.appI18n.t('web.AUTH.TELEFONE_JA_CADASTRADO')
      );
    }

    const adminRole = categoriasOrganizador.find(
      (categoria) => categoria.nome == OrganizadorRolesEnum.Admin
    );

    if (!adminRole) {
      throw new BadRequestException(
        'Configuração inválida: cargo Admin não encontrado. Verifique a tabela de papéis do organizador.'
      );
    }

    await this.organizadoresService.create({
      clienteDados: {
        nome: this.cryptoService.criptografaMaoDupla(body.nome),
        email: emailClienteCriptografado,
        telefone: telefoneClienteCriptografado,
      },
      organizador: {
        ativo: true,
        nome: this.cryptoService.criptografaMaoDupla(body.nomeOrganizador),
        email: emailOrganizadorCriptografado,
        senha: this.cryptoService.criptografaMaoUnica(body.senhaOrganizador),
        roleId: adminRole.id,
      },
    });

    return this.appI18n.t('web.AUTH.CLIENTE_CADASTRADO_SUCESSO');
  }

  private gerarTokenRecuperacaoSenha(): string {
    return Math.floor(10000 + Math.random() * 90000).toString();
  }

  private async createToken(
    organizadorId: string,
    queryRunner?: QueryRunner
  ): Promise<TokenRecuperacaoSenhaOrganizador> {
    let token: string;
    let tokenAtivo: TokenRecuperacaoSenhaOrganizador;
    const manager = queryRunner ? queryRunner.manager : this.resetTokenRepository.manager;

    do {
      token = this.gerarTokenRecuperacaoSenha();

      tokenAtivo = await manager.findOne(TokenRecuperacaoSenhaOrganizador, {
        where: { token, ativo: true },
      });
    } while (tokenAtivo);

    return manager.save(TokenRecuperacaoSenhaOrganizador, {
      token,
      ativo: true,
      organizadorId,
    });
  }

  async requestNewPassword(body: WebRequestPasswordDTO) {
    const emailOrganizadorCriptografado = this.cryptoService.criptografaMaoDupla(body.emailOrganizador);

    const emailClienteCriptografado = this.cryptoService.criptografaMaoDupla(body.emailCliente);

    const organizador = await this.organizadoresService.findOrganizadorByCliente(emailOrganizadorCriptografado, emailClienteCriptografado);

    if (!organizador) {
      throw new BadRequestException(
        this.appI18n.t('web.AUTH.ORGANIZADOR_NAO_ENCONTRADO')
      );
    }

    if (!organizador.ativo) {
      throw new BadRequestException(
        this.appI18n.t('web.AUTH.ORGANIZADOR_INATIVO')
      );
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const tokenExistentes = await queryRunner.manager.findBy(TokenRecuperacaoSenhaOrganizador, {
        organizadorId: organizador.id,
      });

      await Promise.all(
        tokenExistentes.map((t) =>
          queryRunner.manager.save(TokenRecuperacaoSenhaOrganizador, { ...t, ativo: false }))
      );

      const novoToken = await this.createToken(organizador.id, queryRunner);

      const nomeLegivel = this.cryptoService.descriptografaMaoDupla(organizador.nome);
      const emailClienteLegivel = this.cryptoService.descriptografaMaoDupla(organizador.cliente.dados.email);

      const tituloRecuperacao = this.appI18n.t('mobile.AUTH.EMAIL_RECUPERACAO_TITULO');

      const olaNome = this.appI18n.t('mobile.AUTH.EMAIL_RECUPERACAO_OLA', { args: { nome: nomeLegivel } });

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
        token: novoToken.token,
        codigoVerificacaoRotulo: this.appI18n.t('web.AUTH.CODIGO_VERIFICACAO'),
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
        token: novoToken.token,
        codigoVerificacaoRotulo: this.appI18n.t('web.AUTH.CODIGO_VERIFICACAO'),
        validadeInstrucao: validadeRecuperacao,
        segurancaAviso: segurancaRecuperacao,
        naoSolicitouAviso: naoSolicitouRecuperacao,
        direitosReservados: direitosRecuperacao,
        emailAutomatico: automaticoRecuperacao,
      });

      const logoPath = imagesImports.logoHorizAzul;

       const listUnsubscribeUrl = 'mailto:suporte@mymobiconf.com';
       
      const tituloNotificacao = this.appI18n.t('web.AUTH.EMAIL_NOTIF_CLIENTE_TITULO');
      const corpoNotificacao = this.appI18n.t('web.AUTH.EMAIL_NOTIF_CLIENTE_MENSAGEM', { args: { nome: nomeLegivel } });

      const mensagemCliente = gerarCorpoAvisoEmail({
        titulo: tituloNotificacao,
        saudacao: olaNome,
        mensagemCorpo: corpoNotificacao,
        direitosReservados: direitosRecuperacao,
        emailAutomatico: automaticoRecuperacao,
      });

      const mensagemTextoCliente = gerarTextoSimplesAvisoEmail({
        titulo: tituloNotificacao,
        saudacao: olaNome,
        mensagemCorpo: corpoNotificacao,
        direitosReservados: direitosRecuperacao,
        emailAutomatico: automaticoRecuperacao,
      });

      await Promise.all([
        this.emailService.enviarEmail(
          body.emailOrganizador,
          this.appI18n.t('web.AUTH.EMAIL_RECUPERACAO_ASSUNTO'),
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
        ),
        this.emailService.enviarEmail(
          emailClienteLegivel,
          this.appI18n.t('web.AUTH.EMAIL_NOTIF_CLIENTE_ASSUNTO'),
          mensagemCliente,
          [
            {
              filename: 'logo.png',
              path: logoPath,
              cid: 'logo',
            },
          ],
          mensagemTextoCliente,
          listUnsubscribeUrl
        )
      ]);

      await queryRunner.commitTransaction();

      return this.appI18n.t('web.AUTH.TOKEN_ENVIADO_SUCESSO');
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async updatePassword(body: WebUpdatePasswordDTO) {
    const tokenAtivo = await this.resetTokenRepository.findOneBy({
      token: body.token,
      ativo: true,
    });

    if (!tokenAtivo) {
      throw new BadRequestException(
        this.appI18n.t('web.AUTH.TOKEN_INCORRETO')
      );
    }

    const organizador = await this.organizadorRepository.findOneBy({
      id: tokenAtivo.organizadorId,
    })

    if (!organizador) {
      throw new NotFoundException(
        this.appI18n.t('web.AUTH.ORGANIZADOR_NAO_ENCONTRADO')
      );
    }

    if (!organizador.ativo) {
      throw new BadRequestException(
        this.appI18n.t('web.AUTH.ORGANIZADOR_INATIVO')
      );
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.manager.save(ClienteOrganizadores, {
        ...organizador, senha: this.cryptoService.criptografaMaoUnica(body.senha),
      });

      await queryRunner.manager.save(TokenRecuperacaoSenhaOrganizador, {
        ...tokenAtivo, ativo: false
      });

      await queryRunner.commitTransaction();

      return this.appI18n.t('web.AUTH.SENHA_MODIFICADA_SUCESSO');
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }
}