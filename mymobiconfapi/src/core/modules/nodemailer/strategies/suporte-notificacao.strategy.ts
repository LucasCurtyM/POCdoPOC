import { NotificacaoSuporteDto } from 'src/web/suporte/dto/notificacao-suporte.dto';
import { AppI18nService } from '../../../i18n/app-i18n.service';

export const gerarTemplateSuporte = (dto: NotificacaoSuporteDto, i18n: AppI18nService): string => {
  const primaryColor = '#1a237e';
  const backgroundColor = '#f4f7f9';
  const cardColor = '#ffffff';
  const textColor = '#333333';
  const labelColor = '#1a237e';
  const footerColor = '#888888';

  const idiomaHtml = i18n.t('web.SUPORTE.IDIOMA_HTML');
  const tituloMetatag = i18n.t('web.SUPORTE.TITULO_METATAG');
  const marcaCabecalho = i18n.t('web.SUPORTE.MARCA_CABECALHO');
  const tituloConteudo = i18n.t('web.SUPORTE.TITULO_CONTEUDO');
  const subtituloConteudo = i18n.t('web.SUPORTE.SUBTITULO_CONTEUDO');
  const rotuloParticipante = i18n.t('web.SUPORTE.ROTULO_PARTICIPANTE');
  const rotuloEmail = i18n.t('web.SUPORTE.ROTULO_EMAIL');
  const rotuloTelefone = i18n.t('web.SUPORTE.ROTULO_TELEFONE');
  const valorNaoInformado = i18n.t('web.SUPORTE.VALOR_NAO_INFORMADO');
  const rotuloAssunto = i18n.t('web.SUPORTE.ROTULO_ASSUNTO');
  const rotuloMensagem = i18n.t('web.SUPORTE.ROTULO_MENSAGEM');
  const avisoRodape = i18n.t('web.SUPORTE.AVISO_RODAPE');
  const recomendacaoRodape = i18n.t('web.SUPORTE.RECOMENDACAO_RODAPE');

  return `
    <!DOCTYPE html>
    <html lang="${idiomaHtml}">
    <head>
      <meta charset="utf-8">
      <title>${tituloMetatag}</title>
    </head>
    <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; background-color: ${backgroundColor};">
      <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${backgroundColor}; padding: 20px 0;">
        <tr>
          <td align="center">
            <!-- Container Principal (Simulando o card) -->
            <table border="0" cellpadding="0" cellspacing="0" width="600" style="background-color: ${cardColor}; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.1); border: 1px solid #e0e0e0;">
              
              <!-- Header -->
              <tr>
                <td style="background-color: ${primaryColor}; padding: 30px; text-align: left;">
                  <h1 style="color: #ffffff; margin: 0; font-size: 22px; font-weight: bold;">${marcaCabecalho}</h1>
                </td>
              </tr>

              <!-- Content Body -->
              <tr>
                <td style="padding: 40px; color: ${textColor};">
                  <h2 style="color: ${primaryColor}; font-size: 20px; margin-top: 0; margin-bottom: 20px; border-bottom: 2px solid #f0f0f0; padding-bottom: 10px;">${tituloConteudo}</h2>
                  <p style="margin-bottom: 25px; font-size: 16px; line-height: 1.5;">${subtituloConteudo}</p>
                  
                  <!-- Info Box (Tabela Interna) -->
                  <table border="0" cellpadding="15" cellspacing="0" width="100%" style="background-color: #f8f9fa; border-radius: 6px; border: 1px solid #e9ecef; margin-bottom: 30px;">
                    <tr>
                      <td style="font-size: 14px; line-height: 1.8;">
                        <strong style="color: ${labelColor};">${rotuloParticipante}:</strong> ${dto.nome}<br>
                        <strong style="color: ${labelColor};">${rotuloEmail}:</strong> ${dto.email}<br>
                        <strong style="color: ${labelColor};">${rotuloTelefone}:</strong> ${dto.telefone || valorNaoInformado}<br>
                        <strong style="color: ${labelColor};">${rotuloAssunto}:</strong> ${dto.assunto}
                      </td>
                    </tr>
                  </table>

                  <!-- Mensagem Section -->
                  <p style="margin: 0 0 10px 0;"><strong style="color: ${labelColor}; font-size: 16px;">${rotuloMensagem}:</strong></p>
                  <table border="0" cellpadding="15" cellspacing="0" width="100%" style="background-color: #ffffff; border-left: 4px solid ${primaryColor}; border-top: 1px solid #e9ecef; border-right: 1px solid #e9ecef; border-bottom: 1px solid #e9ecef; border-radius: 0 4px 4px 0;">
                    <tr>
                      <td style="font-size: 15px; line-height: 1.6; color: #444444; font-style: italic;">
                        ${dto.mensagem.replace(/\n/g, '<br>')}
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Footer -->
              <tr>
                <td style="background-color: #f8f9fa; padding: 25px; text-align: center; color: ${footerColor}; font-size: 12px; line-height: 1.6; border-top: 1px solid #eeeeee;">
                  ${avisoRodape}<br>
                  ${recomendacaoRodape}
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;
};
