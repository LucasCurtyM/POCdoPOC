import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EnderecoEventoLugares } from 'src/core/entities/endereco/endereco-evento-lugares.entity';
import { EnderecoEvento } from 'src/core/entities/endereco/endereco-evento.entity';
import { QrCodeSala } from 'src/core/entities/qrcode/qrcode_sala.entity';
import { DataSource, Repository } from 'typeorm';
import { CriarEnderecoEventoLugarDto } from './dto/criar-endereco-evento-lugar.dto';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { v4 as uuidv4 } from 'uuid';
import { plainToInstance } from 'class-transformer';
import * as QRCode from 'qrcode';
import * as PDFDocument from 'pdfkit';
import * as path from 'path';
import * as fs from 'fs';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { GetSalasQueryParamsDto } from './dto/get-salas-query-params.dto';
import { AtualizarEnderecoEventoLugarDto } from './dto/atualizar-endereco-evento-lugar.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';
import { OrderEnum } from 'src/core/utils/paginacao.dto';

@Injectable()
export class SalasService {
  constructor(
    @InjectRepository(EnderecoEvento)
    private readonly enderecoEventoRepository: Repository<EnderecoEvento>,
    @InjectRepository(EnderecoEventoLugares)
    private readonly enderecoEventoLugaresRepository: Repository<EnderecoEventoLugares>,
    private readonly dataSource: DataSource,
    @InjectRepository(QrCodeSala)
    private readonly qrCodeSalaRepository: Repository<QrCodeSala>,
    @InjectRepository(Atividade)
    private readonly atividadeRepository: Repository<Atividade>,
    private readonly appI18n: AppI18nService
  ) { }

  async createEnderecoLugar(
    createLugarDto: CriarEnderecoEventoLugarDto,
    organizador: ClienteOrganizadores
  ): Promise<EnderecoEventoLugares> {
    const { enderecoId } = createLugarDto;

    const endereco = await this.enderecoEventoRepository.findOne({
      where: { id: enderecoId, deletedAt: null },
    });

    if (!endereco) {
      throw new BadRequestException(
        this.appI18n.t('web.SALAS.ENDERECO_NAO_ENCONTRADO')
      );
    }

    if (organizador.clienteId != endereco.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.SALAS.ACESSO_NEGADO_CLIENTE')
      );
    }

    const novoLugar = await this.enderecoEventoLugaresRepository.save({
      ...createLugarDto,
      createdBy: organizador.id,
      updatedBy: organizador.id,
    });

    const existingQrCode = await this.qrCodeSalaRepository.findOne({
      where: { sala: { id: novoLugar.id } },
    });
    if (existingQrCode) {
      throw new BadRequestException(this.appI18n.t('web.SALAS.JA_POSSUI_QR'));
    }

    const qrCodeId = uuidv4();
    await this.qrCodeSalaRepository.save({
      id: qrCodeId,
      code: qrCodeId,
      salaId: novoLugar.id,
      sala: novoLugar,
    });

    return novoLugar;
  }

  async findAllLugares(
    query: GetSalasQueryParamsDto,
    clienteId: string
  ): Promise<IPaginatedResult<EnderecoEventoLugares>> {
    const {
      page = 1,
      limit = 10,
      order = OrderEnum.DESC,
      search,
      enderecoId,
    } = query;

    const skip = (page - 1) * limit;

    const queryBuilder = this.enderecoEventoLugaresRepository
      .createQueryBuilder('endereco_evento_lugares')
      .leftJoinAndSelect(
        'endereco_evento_lugares.enderecoEvento',
        'endereco_evento'
      )
      .where('endereco_evento_lugares.enderecoId = :enderecoId', {
        enderecoId,
      })
      .andWhere('endereco_evento.clienteId = :clienteId', { clienteId })
      .orderBy('endereco_evento_lugares.createdAt', order)
      .skip(skip)
      .take(limit);

    if (search) {
      queryBuilder.andWhere('endereco_evento_lugares.nome ILIKE :search', {
        search: `%${search}%`,
      });
    }

    const [lugares, total] = await queryBuilder.getManyAndCount();

    return {
      data: plainToInstance(EnderecoEventoLugares, lugares),
      totalItems: total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      itemsPerPage: limit,
    };
  }

  async updateLugar(
    id: string,
    updateLugarDto: AtualizarEnderecoEventoLugarDto,
    organizador: ClienteOrganizadores
  ): Promise<EnderecoEventoLugares> {
    const lugar = await this.enderecoEventoLugaresRepository.findOne({
      where: { id },
      relations: ['enderecoEvento'],
    });

    if (!lugar) {
      throw new BadRequestException(
        this.appI18n.t('web.SALAS.LUGAR_NAO_ENCONTRADO')
      );
    }

    if (lugar.enderecoEvento.clienteId != organizador.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.SALAS.ACESSO_NEGADO_CLIENTE')
      );
    }

    if (updateLugarDto.enderecoId) {
      const endereco = await this.enderecoEventoRepository.findOne({
        where: { id: updateLugarDto.enderecoId, deletedAt: null },
      });

      if (!endereco || endereco.clienteId != organizador.clienteId) {
        throw new BadRequestException(
          this.appI18n.t('web.SALAS.ENDERECO_NAO_ENCONTRADO')
        );
      }
    }

    Object.assign(lugar, updateLugarDto);
    lugar.updatedBy = organizador.id;

    await this.enderecoEventoLugaresRepository.save(lugar);

    return lugar;
  }

  async removeLugar(
    id: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const contextRunner = this.dataSource.createQueryRunner();
    await contextRunner.startTransaction();
    try {
      const lugar = await contextRunner.manager.findOne(EnderecoEventoLugares, {
        where: { id },
        relations: ['enderecoEvento'],
      });

      if (!lugar) {
        throw new BadRequestException(
          this.appI18n.t('web.SALAS.LUGAR_NAO_ENCONTRADO')
        );
      }

      if (lugar.enderecoEvento.clienteId != organizador.clienteId) {
        throw new BadRequestException(
          this.appI18n.t('web.SALAS.ACESSO_NEGADO_CLIENTE')
        );
      }

      const countAtividades = await contextRunner.manager.count(Atividade, {
        where: { lugarId: id },
      });

      if (countAtividades > 0) {
        throw new BadRequestException(this.appI18n.t('web.SALAS.SALA_EM_USO'));
      }

      await contextRunner.manager.delete(EnderecoEventoLugares, id);

      await contextRunner.commitTransaction();

      return this.appI18n.t('web.SALAS.REMOVIDO_SUCESSO');
    } catch (error) {
      await contextRunner.rollbackTransaction();
      throw error;
    } finally {
      await contextRunner.release();
    }
  }

  async getQrCodeSala(
    lugarId: string,
    eventoId: string,
    clienteId: string
  ): Promise<{ buffer: Buffer; filename: string }> {
    const lugar = await this.enderecoEventoLugaresRepository.findOne({
      where: { id: lugarId },
      relations: ['qrCodeSala', 'enderecoEvento'],
    });

    if (!lugar) {
      throw new BadRequestException(
        this.appI18n.t('web.SALAS.LUGAR_NAO_ENCONTRADO')
      );
    }

    if (clienteId != lugar.enderecoEvento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.SALAS.ACESSO_NEGADO_CLIENTE')
      );
    }

    if (!lugar.qrCodeSala || !lugar.qrCodeSala.code) {
      throw new BadRequestException(this.appI18n.t('web.SALAS.QR_INVALIDO'));
    }

    // Nome do local com rótulo
    const rotuloPdf = this.appI18n.t('web.SALAS.ROTULO_PDF');
    const localPadrao = this.appI18n.t('web.SALAS.LOCAL_PADRAO');
    const fullTitle = `${rotuloPdf} | ${lugar.nome ?? localPadrao}`;

    const baseUrl = process.env.APP_DEEPLINK_URL;
    const checkinUrl = `${baseUrl}/checkin/atividade?code=${lugar.qrCodeSala.code}&eventoId=${eventoId}`;

    const qrCodeBuffer = await QRCode.toBuffer(checkinUrl, {
      type: 'png',
      width: 800,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#041D5E',
        light: '#FFFFFF',
      },
    });

    // criação do pdf para check-in
    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      info: {
        Title: `QR Code Check-in: ${fullTitle}`,
        Author: 'myMobiConf',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    const endPromise = new Promise<Buffer>((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));
    });

    // constantes valores
    const A4_WIDTH = doc.page.width;
    const A4_HEIGHT = doc.page.height;
    const HEADER_HEIGHT = 75;
    const QR_SIZE = 220;
    const SPACING = 100;

    // carrega fonte do mmc
    const FONT_PATH = path.resolve(
      process.cwd(),
      'src',
      'core',
      'fonts',
      'Mbkaos.ttf'
    );
    doc.registerFont('Mbkaos', FONT_PATH).font('Mbkaos');

    // carrega logo do mmc
    doc.rect(0, 0, A4_WIDTH, HEADER_HEIGHT).fill('#F0F0F0');
    const logoPath = path.resolve(
      process.cwd(),
      'src',
      'core',
      'image',
      'myMobiConf.png'
    );
    doc.image(logoPath, 40, 18, { height: 40 });
    doc
      .fontSize(36)
      .fillColor('#000000')
      .text(`myMobiConf`, 100, 16);

    const nomeExibido = lugar.nome ?? localPadrao;

    // Cálculo responsivo do nome da sala
    let nameFontSize = 38;
    const maxTextWidth = A4_WIDTH - 135; // Deixa 40 de margem de cada lado + 40 do ícone + 15 de espaçamento

    // Reduz o tamanho da fonte se o nome for muito longo
    while (
      doc.fontSize(nameFontSize).widthOfString(nomeExibido) > maxTextWidth &&
      nameFontSize > 20
    ) {
      nameFontSize -= 2;
    }

    const nameHeight = doc.fontSize(nameFontSize).heightOfString(nomeExibido, {
      width: maxTextWidth,
      align: 'left',
    });

    // Ajusta a altura da barra se o nome precisar de mais espaço (wrap)
    const TOP_BAR_HEIGHT = 60;
    const dynamicNameBarHeight = Math.max(TOP_BAR_HEIGHT, nameHeight + 20);

    // 1. Barra de Cima (Azul Escuro - Ícone + Nome)
    doc.rect(0, HEADER_HEIGHT, A4_WIDTH, dynamicNameBarHeight).fill('#041D5E'); 
    
    const iconSizeTop = 40;
    const measuredWidth = doc.fontSize(nameFontSize).widthOfString(nomeExibido);
    const actualTextWidth = Math.min(measuredWidth, maxTextWidth);
    const topGroupWidth = iconSizeTop + 15 + actualTextWidth;
    const topGroupX = (A4_WIDTH - topGroupWidth) / 2;
    
    // Centro vertical da barra para alinhar ícone e texto
    const centerY = HEADER_HEIGHT + dynamicNameBarHeight / 2;

    // Ícone na barra de cima (Cadeira) - Alinhado pelo centro
    doc.save()
      .translate(topGroupX, centerY - iconSizeTop / 2)
      .scale(iconSizeTop / 100)
      .fillColor('#FFFFFF')
      .rect(30, 0, 40, 50).fill()
      .rect(25, 50, 50, 8).fill()
      .rect(30, 58, 3, 25).fill()
      .rect(67, 58, 3, 25).fill()
      .restore();

    doc
      .fontSize(nameFontSize)
      .fillColor('#FFFFFF')
      .text(nomeExibido, topGroupX + iconSizeTop + 15, centerY - nameHeight / 2, {
        width: actualTextWidth,
        align: 'left',
      });

    // 2. Rodapé no Final da Página (Escura - Apenas Rótulo)
    const FOOTER_BAR_HEIGHT = TOP_BAR_HEIGHT;
    const footerY = A4_HEIGHT - FOOTER_BAR_HEIGHT;
    doc.rect(0, footerY, A4_WIDTH, FOOTER_BAR_HEIGHT).fill('#041D5E');
    
    const labelText = this.appI18n.t('web.SALAS.ROTULO_PDF');
    const labelFontSize = 28;
    doc
      .fontSize(labelFontSize)
      .fillColor('#FFFFFF')
      .text(labelText, 0, footerY + (FOOTER_BAR_HEIGHT - labelFontSize) / 2 + 2, {
        align: 'center',
        width: A4_WIDTH
      });

    // definição da mensagem do fazer check-in
    const contentStartY = HEADER_HEIGHT + dynamicNameBarHeight;
    const contentAreaHeight = A4_HEIGHT - contentStartY - FOOTER_BAR_HEIGHT;

    const textoInstrucao = this.appI18n.t('web.SALAS.INSTRUCAO_PDF');
    const alturaInstrucao = doc
      .fontSize(24)
      .heightOfString(textoInstrucao, { width: A4_WIDTH - 80 });
    const totalContentHeight = alturaInstrucao + SPACING + QR_SIZE;
    
    const blockStartY = contentStartY + (contentAreaHeight - totalContentHeight) / 2;

    doc
      .fontSize(24)
      .fillColor('#555555')
      .text(textoInstrucao, 0, blockStartY, { align: 'center' });

    const qrX = (A4_WIDTH - QR_SIZE) / 2;
    const qrY = blockStartY + alturaInstrucao + SPACING;
    doc.image(qrCodeBuffer, qrX, qrY, { width: QR_SIZE });

    const logoOnQrSize = 50;
    const logoOnQrX = qrX + (QR_SIZE - logoOnQrSize) / 2;
    const logoOnQrY = qrY + (QR_SIZE - logoOnQrSize) / 2;

    doc.image(logoPath, logoOnQrX, logoOnQrY, {
      width: logoOnQrSize,
      height: logoOnQrSize,
    });

    doc.end();
    //finaliza montagem do pdf

    const buffer = await endPromise;
    const filename = `qrcode-${fullTitle.replace(/\s+/g, '-').toLowerCase()}.pdf`;

    return { buffer, filename };
  }

  async findOnePublic(lugarId: string): Promise<EnderecoEventoLugares> {
    return this.enderecoEventoLugaresRepository.findOne({
      where: { id: lugarId },
      relations: ['qrCodeSala', 'enderecoEvento'],
    });
  }

  async exibirSalaHtml(
    lugarId: string,
    eventoId: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const lugar = await this.findOnePublic(lugarId);

    if (!lugar) {
      throw new BadRequestException(
        this.appI18n.t('web.SALAS.LUGAR_NAO_ENCONTRADO')
      );
    }

    if (organizador.clienteId !== lugar.enderecoEvento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.SALAS.ACESSO_NEGADO_CLIENTE')
      );
    }

    if (!lugar.qrCodeSala || !lugar.qrCodeSala.code) {
      throw new BadRequestException(this.appI18n.t('web.SALAS.QR_INVALIDO'));
    }

    const rotulo = this.appI18n.t('web.SALAS.ROTULO_PDF');
    const localPadrao = this.appI18n.t('web.SALAS.LOCAL_PADRAO');
    const textoInstrucao = this.appI18n.t('web.SALAS.INSTRUCAO_PDF');

    const baseUrl = process.env.APP_DEEPLINK_URL;
    const checkinUrl = `${baseUrl}/checkin/atividade?code=${lugar.qrCodeSala.code}&eventoId=${eventoId}`;

    const qrCodeDataUrl = await QRCode.toDataURL(checkinUrl, {
      errorCorrectionLevel: 'H',
      width: 400,
      margin: 1,
      color: {
        dark: '#041D5E',
        light: '#FFFFFF',
      },
    });

    const logoDataUrl = this.getLogoBase64();

    const localizacao = lugar.enderecoEvento?.nome ?? '';

    const iconSvg = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="display:inline-block;vertical-align:middle;margin-right:6px;">
        <path d="M4 18v3h3v-3h10v3h3v-3h1V8h-1V3H3v5H2v10h2zm2-10h12v8H6V8zm-1-3h14v2H5V5z"/>
      </svg>
    `;

    return this.renderHtml({
      lang: 'pt',
      title: `${rotulo} | ${lugar.nome ?? localPadrao}`,
      rotulo,
      name: lugar.nome ?? localPadrao,
      subtitle: localizacao,
      textoInstrucao,
      qrCodeDataUrl,
      logoDataUrl,
      iconSvg,
    });
  }

  private getLogoBase64(): string {
    try {
      const logoPath = path.resolve(
        process.cwd(),
        'src',
        'core',
        'image',
        'myMobiConf.png'
      );
      if (fs.existsSync(logoPath)) {
        const logoBase64 = fs.readFileSync(logoPath).toString('base64');
        return `data:image/png;base64,${logoBase64}`;
      }
    } catch (e) {
      // Fallback vazio
    }
    return '';
  }

  private renderHtml(dados: {
    lang: string;
    title: string;
    rotulo: string;
    name: string;
    subtitle: string;
    textoInstrucao: string;
    qrCodeDataUrl: string;
    logoDataUrl: string;
    iconSvg: string;
  }): string {
    return `<!DOCTYPE html>
<html lang="${dados.lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${dados.title}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;800&display=swap" rel="stylesheet">
  <style>
    :root {
      --primary: #041d5e;
      --accent: #00e5ff;
      --text: #ffffff;
      --bg: #0c0e17;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: 'Outfit', sans-serif;
      background: linear-gradient(135deg, #041d5e 0%, #0a0b14 100%);
      color: var(--text);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      padding: 20px;
    }
    /* Container 16:9 responsivo */
    .signage-container {
      width: 100%;
      max-width: 1200px;
      aspect-ratio: 16 / 9;
      background: rgba(255, 255, 255, 0.03);
      backdrop-filter: blur(25px);
      -webkit-backdrop-filter: blur(25px);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 32px;
      box-shadow: 0 30px 60px rgba(0, 0, 0, 0.6), 0 0 50px rgba(4, 29, 94, 0.4);
      display: grid;
      grid-template-columns: 1.2fr 1fr;
      padding: 48px;
      gap: 32px;
      position: relative;
    }
    /* Detalhes de brilho de fundo no container */
    .signage-container::before {
      content: '';
      position: absolute;
      top: -10%;
      right: -10%;
      width: 300px;
      height: 300px;
      background: radial-gradient(circle, rgba(0, 229, 255, 0.12) 0%, transparent 70%);
      pointer-events: none;
    }
    .left-section {
      display: flex;
      flex-direction: column;
      justify-content: center;
      height: 100%;
      min-width: 0;
      gap: 24px;
    }
    .brand-header {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .logo-img {
      height: 48px;
    }
    .brand-name {
      font-size: 32px;
      font-weight: 800;
      letter-spacing: -0.5px;
      background: linear-gradient(135deg, #ffffff 60%, #a5b4fc 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .content-body {
      padding-right: 16px;
      display: flex;
      flex-direction: column;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      padding: 8px 16px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.15);
      font-size: 14px;
      font-weight: 600;
      letter-spacing: 1px;
      text-transform: uppercase;
      margin-bottom: 12px;
      color: var(--accent);
      gap: 8px;
      align-self: flex-start;
    }
    .title-name {
      font-size: clamp(28px, 3.5vw, 48px);
      font-weight: 800;
      line-height: 1.1;
      letter-spacing: -1px;
      margin-bottom: 16px;
      word-wrap: break-word;
      overflow-wrap: break-word;
      word-break: break-word;
    }
    .subtitle-location {
      font-size: 18px;
      color: rgba(255, 255, 255, 0.6);
      font-weight: 400;
    }
    .cta-section {
      margin-top: auto;
    }
    .cta-message {
      font-size: 18px;
      color: rgba(255, 255, 255, 0.85);
      line-height: 1.5;
      font-weight: 600;
      letter-spacing: -0.2px;
    }
    .right-section {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      position: relative;
      min-width: 0;
    }
    .qr-wrapper {
      position: relative;
      background: #ffffff;
      padding: 24px;
      border-radius: 28px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4), 0 0 30px rgba(0, 229, 255, 0.1);
      transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      max-width: 320px;
      aspect-ratio: 1 / 1;
    }
    .qr-wrapper:hover {
      transform: scale(1.05);
    }
    .qr-image {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    /* Logo flutuante no centro do QR Code */
    .qr-center-logo {
      position: absolute;
      width: 54px;
      height: 54px;
      background: #ffffff;
      padding: 6px;
      border-radius: 12px;
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.15);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .qr-center-logo img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    /* Responsividade para telas menores/mobile */
    @media (max-width: 768px) {
      body {
        overflow-y: auto;
      }
      .signage-container {
        grid-template-columns: 1fr;
        aspect-ratio: auto;
        padding: 32px;
        gap: 32px;
      }
      .left-section {
        align-items: center;
        text-align: center;
        justify-content: center;
      }
      .content-body {
        padding-right: 0;
        margin: 24px 0;
      }
      .right-section {
        margin-top: 16px;
      }
    }
  </style>
</head>
<body>
  <div class="signage-container">
    <div class="left-section">
      <div class="brand-header">
        <img class="logo-img" src="${dados.logoDataUrl}" alt="myMobiConf Logo">
        <span class="brand-name">myMobiConf</span>
      </div>
      <div class="content-body">
        <span class="badge">
          ${dados.iconSvg}
          ${dados.rotulo}
        </span>
        <h1 class="title-name">${dados.name}</h1>
        <p class="subtitle-location">${dados.subtitle}</p>
      </div>
      <div class="cta-section">
        <p class="cta-message">🚀 ${dados.textoInstrucao}</p>
      </div>
    </div>
    <div class="right-section">
      <div class="qr-wrapper">
        <img class="qr-image" src="${dados.qrCodeDataUrl}" alt="QR Code">
        <div class="qr-center-logo">
          <img src="${dados.logoDataUrl}" alt="Logo">
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
  }
}
