import { MailerService } from '@nestjs-modules/mailer';
import { Injectable } from '@nestjs/common';

@Injectable()
export class EmailService {
  constructor(private readonly mailerService: MailerService) {}

  async enviarEmail(
    destinatario: string,
    assunto: string,
    mensagem: string,
    attachments?: any[],
    mensagemTexto?: string,
    listUnsubscribeUrl?: string
  ): Promise<void> {
    
    const headers: any = {};
    
    if (listUnsubscribeUrl) {
      headers['List-Unsubscribe'] = `<${listUnsubscribeUrl}>`;
    }

    const mailOptions = {
      to: destinatario,
      subject: assunto,
      html: mensagem,
      text: mensagemTexto,
      attachments,
      headers,
    };

    await this.mailerService.sendMail(mailOptions);
  }
}
