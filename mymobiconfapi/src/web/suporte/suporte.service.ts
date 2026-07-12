import { Injectable } from '@nestjs/common';
import { EmailService } from 'src/core/modules/nodemailer/mailer.service';
import { NotificacaoSuporteDto } from './dto/notificacao-suporte.dto';
import { gerarTemplateSuporte } from 'src/core/modules/nodemailer/strategies/suporte-notificacao.strategy';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

@Injectable()
export class SuporteService {
  constructor(
    private readonly emailService: EmailService,
    private readonly appI18n: AppI18nService,
  ) {}

  async enviarNotificacaoSuporte(dto: NotificacaoSuporteDto) {
    const emailDestinatario = process.env.EMAIL_SUPORTE_CORPORATIVO;
    const introAssunto = this.appI18n.t('web.SUPORTE.EMAIL_ASSUNTO');
    const assunto = `${introAssunto}: ${dto.assunto}`;
    
    // Passamos o serviço de internacionalização para a estratégia resolver as chaves fixas
    const html = gerarTemplateSuporte(dto, this.appI18n);

    // Pega apenas o primeiro e-mail para o botão de Unsubscribe (Padrão exigido pelo Google/Apple)
    const primeiroEmail = emailDestinatario.split(',')[0].trim();
    const listUnsubscribeUrl = `mailto:${primeiroEmail}`;

    await this.emailService.enviarEmail(
      emailDestinatario,
      assunto,
      html,
      null, // attachments
      null, // mensagemTexto
      listUnsubscribeUrl // listUnsubscribeUrl
    );

    return {
      message: this.appI18n.t('web.SUPORTE.CONTATO_ENVIADO_SUCESSO'),
    };
  }
}
