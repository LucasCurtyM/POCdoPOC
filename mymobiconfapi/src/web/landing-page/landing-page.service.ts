import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmailService } from 'src/core/modules/nodemailer/mailer.service';
import { SolicitacaoOrcamentoDto } from './dto/solicitacao-orcamento.dto';
import { AppI18nService } from 'src/core/i18n/app-i18n.service';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class LandingPageService {
  constructor(
    private readonly emailService: EmailService,
    private readonly appI18n: AppI18nService,
    private readonly configService: ConfigService
  ) {}

  async solicitarOrcamento(
    dto: SolicitacaoOrcamentoDto
  ): Promise<{ mensagem: string }> {
    const assunto = `Nova Solicitação de Orçamento: ${dto.nomeEvento}`;

    const mensagemHtml = `
      <h2>Nova Solicitação de Orçamento</h2>
      <p><strong>Nome:</strong> ${dto.nome}</p>
      <p><strong>Telefone:</strong> ${dto.telefone}</p>
      <p><strong>E-mail:</strong> ${dto.email}</p>
      <p><strong>Nome do Evento:</strong> ${dto.nomeEvento}</p>
      <p><strong>Data de Início:</strong> ${dto.dataInicio}</p>
      <p><strong>Local:</strong> ${dto.local}</p>
      <p><strong>Número de Participantes:</strong> ${dto.numeroParticipantes}</p>
    `;

    const emailDestino = this.configService.get<string>(
      'DESTINO_ORCAMENTO_EMAIL'
    );

    await this.emailService
      .enviarEmail(emailDestino, assunto, mensagemHtml)
      .catch(() => {
        throw new InternalServerErrorException(
          this.appI18n.t('web.LANDING_PAGE.ERRO_ENVIO_ORCAMENTO')
        );
      });

    return {
      mensagem: this.appI18n.t('web.LANDING_PAGE.SOLICITACAO_ENVIADA_SUCESSO'),
    };
  }

  async getImageEventoLandingPage() {
    const filePath = path.join(
      __dirname,
      'json',
      'image-evento-landingPage.json'
    );

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException(
        this.appI18n.t('web.LANDING_PAGE.ARQUIVO_NAO_ENCONTRADO')
      );
    }

    const fileData = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(fileData);
  }
}
