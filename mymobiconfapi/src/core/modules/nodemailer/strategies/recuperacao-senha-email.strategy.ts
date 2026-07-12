export interface RecoveryEmailData {
  titulo: string;
  saudacao: string;
  mensagemCorpo: string;
  token: string;
  codigoVerificacaoRotulo: string;
  validadeInstrucao: string;
  segurancaAviso: string;
  naoSolicitouAviso: string;
  direitosReservados: string;
  emailAutomatico: string;
}

// Essas 2 função são responsáveis por gerar o corpo do email, uma em formato HTML e outra em formato texto.
// O formato HTML é para os clientes que recebem email em HTML (Dispositivos novos, Outlook, Gmail, etc), e o formato texto é para os clientes que recebem email em texto (Dispositivos antigos).
// Se for modificar um tem que modificar o outro, para ficarem condizentes. 
export const gerarCorpoEmail = (data: RecoveryEmailData): string => {
  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${data.titulo}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #f4f7f6;
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    table {
      border-collapse: collapse;
    }
    .wrapper {
      width: 100%;
      background-color: #f4f7f6;
      padding: 0 0 40px 0;
    }
    .container {
      width: 100% !important;
      max-width: 600px !important;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 4px 15px rgba(0,0,0,0.05);
    }
    .header {
      padding: 0;
      text-align: center;
    }
    .content {
      padding: 40px;
      color: #333333;
    }
    .title {
      margin-top: 0;
      color: #132048;
      font-size: 24px;
      font-weight: 600;
    }
    .text {
      font-size: 16px;
      line-height: 1.6;
      margin-bottom: 20px;
    }
    .token-container {
      text-align: center;
      margin: 35px 0;
    }
    .token-box {
      display: inline-block;
      padding: 18px 35px;
      background-color: #f8f9fa;
      border: 2px dashed #132048;
      border-radius: 8px;
      font-size: 36px;
      font-weight: bold;
      color: #132048;
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
      -webkit-user-select: all;
      user-select: all;
    }
    .info-text {
      font-size: 14px;
      line-height: 1.5;
      color: #666666;
      margin-bottom: 15px;
    }
    .footer {
      background-color: #f8f9fa;
      padding: 25px;
      border-top: 1px solid #eeeeee;
      color: #888888;
      font-size: 12px;
      line-height: 1.5;
      text-align: center;
    }
    @media only screen and (max-width: 620px) {
      .container {
        width: 100% !important;
        border-radius: 0 !important;
      }
      .content {
        padding: 30px 20px !important;
      }
      .token-box {
        padding: 15px 20px !important;
        font-size: 28px !important;
        letter-spacing: 5px !important;
      }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f4f7f6; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
  <div class="wrapper" style="background-color: #f4f7f6; padding: 0 0 40px 0; width: 100% !important;">
    <table class="container" align="center" cellpadding="0" cellspacing="0" border="0" width="600" style="margin: 0 auto; background-color: #ffffff; width: 100%; max-width: 600px;">
      
      <!-- Header/Logo (Sem fundo colorido, altura 450px) -->
      <tr>
        <td class="header" align="center" style="padding: 0;">
          <img src="cid:logo" alt="myMobiConf Logo" height="450" style="display: block; width: auto; height: auto; max-width: 100%; max-height: 450px; margin: 0 auto; border: 0;">
        </td>
      </tr>
      
      <!-- Content Section -->
      <tr>
        <td class="content">
          <h2 class="title">${data.titulo}</h2>
          <p class="text">${data.saudacao}</p>
          <p class="text">${data.mensagemCorpo}</p>

          <!-- Verification Code -->
          <div class="token-container" style="text-align: center; margin: 35px 0;">
            <p class="text" style="font-weight: bold; margin-bottom: 10px;">${data.codigoVerificacaoRotulo}</p>
            <span class="token-box" style="display: inline-block; padding: 18px 35px; background-color: #f8f9fa; border: 2px dashed #132048; border-radius: 8px; font-size: 36px; font-weight: bold; color: #132048; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; -webkit-user-select: all; user-select: all;">${data.token}</span>
          </div>

          <!-- Validity and Instructions -->
          <p class="info-text">
            <strong>${data.validadeInstrucao}</strong> ${data.segurancaAviso}
          </p>
          <p class="info-text">
            ${data.naoSolicitouAviso}
          </p>
        </td>
      </tr>
      
      <!-- Footer Section -->
      <tr>
        <td class="footer">
          <p style="margin: 0 0 5px 0;">© ${new Date().getFullYear()} myMobiConf. ${data.direitosReservados}</p>
          <p style="margin: 0;">${data.emailAutomatico}</p>
        </td>
      </tr>
      
    </table>
  </div>
</body>
</html>
  `;
};

export const gerarTextoSimplesEmail = (data: RecoveryEmailData): string => {
  return `${data.titulo}

${data.saudacao}

${data.mensagemCorpo}

${data.codigoVerificacaoRotulo}: ${data.token}

${data.validadeInstrucao} ${data.segurancaAviso}
${data.naoSolicitouAviso}

© ${new Date().getFullYear()} myMobiConf. ${data.direitosReservados}
${data.emailAutomatico}`;
};
