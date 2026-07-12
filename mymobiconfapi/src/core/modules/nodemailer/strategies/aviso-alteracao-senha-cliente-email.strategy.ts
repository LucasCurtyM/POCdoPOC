export interface NotificationEmailData {
  titulo: string;
  saudacao: string;
  mensagemCorpo: string;
  direitosReservados: string;
  emailAutomatico: string;
}

export const gerarCorpoAvisoEmail = (data: NotificationEmailData): string => {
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

export const gerarTextoSimplesAvisoEmail = (data: NotificationEmailData): string => {
  return `${data.titulo}

${data.saudacao}

${data.mensagemCorpo}

© ${new Date().getFullYear()} myMobiConf. ${data.direitosReservados}
${data.emailAutomatico}`;
};
