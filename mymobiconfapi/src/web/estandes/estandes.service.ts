import { BadRequestException, Injectable } from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import * as path from 'path';
import * as fs from 'fs';
import * as QRCode from 'qrcode';
import * as PDFDocument from 'pdfkit';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { EventoEstandesImagem } from 'src/core/entities/evento/evento-estandes-imagem.entity';
import { EventoEstandes } from 'src/core/entities/evento/evento-estandes.entity';
import { EventoEstandesDatas } from 'src/core/entities/evento/evento-estandes-datas.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { S3Service } from 'src/core/modules/aws_image/aws_image.service';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { Repository, DataSource } from 'typeorm';
import { UpdateEventoEstandesDto } from './dto/atualizar-evento-estandes.dto';
import { CriarEventoEstandesDto } from './dto/criar-evento-estandes.dto';
import { EventoCacheService } from '../evento/evento-cache.service';
import { OrderEnum, PaginacaoDto } from 'src/core/utils/paginacao.dto';
import { IPaginatedResult } from 'src/core/utils/paginacao.interfaces';

@Injectable()
export class EstandesService {
  constructor(
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectRepository(EventoEstandes)
    private readonly eventoEstandesRepository: Repository<EventoEstandes>,
    @InjectRepository(EventoEstandesImagem)
    private readonly eventoEstandesImagem: Repository<EventoEstandesImagem>,
    @InjectRepository(EventoEstandesDatas)
    private readonly eventoEstandesDatas: Repository<EventoEstandesDatas>,
    private readonly dataSource: DataSource,
    private readonly s3Service: S3Service,
    private readonly cryptoService: CryptoService,
    private readonly appI18n: AppI18nService,
    private readonly eventoCacheService: EventoCacheService
  ) {}

  async criar(
    criarEventoEstandesDto: CriarEventoEstandesDto,
    organizador: ClienteOrganizadores
  ): Promise<EventoEstandes> {
    const evento = await this.eventoRepository.findOne({
      where: { id: criarEventoEstandesDto.eventoId },
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.EVENTO_NAO_ENCONTRADO')
      );
    }

    if (evento.clienteId != organizador.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.ACESSO_NEGADO')
      );
    }

    const novoEstande = this.eventoEstandesRepository.create({
      nome: criarEventoEstandesDto.nome,
      descricao: criarEventoEstandesDto.descricao,
      eventoId: criarEventoEstandesDto.eventoId,
      lugarId: criarEventoEstandesDto.lugarId,
      site: criarEventoEstandesDto.site,
      createdBy: organizador.id,
      updatedBy: organizador.id,
      datas: criarEventoEstandesDto.datas.map((d) =>
        this.eventoEstandesDatas.create({ data: d })
      ),
    });

    const response = await this.eventoEstandesRepository.save(novoEstande);

    await this.eventoCacheService.invalidarCache(evento.id);

    return plainToInstance(EventoEstandes, response);
  }

  async encontrarEstandesEvento(
    idEvento: string,
    clienteId: string,
    paginacaoDTO: PaginacaoDto
  ): Promise<IPaginatedResult<EventoEstandes>> {
    const {
      page = 1,
      limit = 10,
      search,
      order = OrderEnum.DESC,
    } = paginacaoDTO;
    const skip = (page - 1) * limit;

    const evento = await this.eventoRepository.findOne({
      where: { id: idEvento, deletedAt: null },
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.EVENTO_NAO_ENCONTRADO')
      );
    }

    if (clienteId != evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.ACESSO_NEGADO')
      );
    }

    const queryBuilder =
      this.eventoEstandesRepository.createQueryBuilder('evento_estandes');

    queryBuilder
      .leftJoinAndSelect('evento_estandes.imagem', 'imagem')
      .leftJoinAndSelect('evento_estandes.datas', 'datas')
      .leftJoinAndSelect('evento_estandes.lugar', 'lugar')
      .where('evento_estandes.eventoId = :idEvento', { idEvento })
      .andWhere(
        search ? 'evento_estandes.nome ILIKE :searchTerm' : '1=1',
        search ? { searchTerm: `%${search}%` } : {}
      )
      .orderBy('evento_estandes.createdAt', order)
      .skip(skip)
      .take(limit);

    const total = await queryBuilder.getCount();
    const estandes = await queryBuilder.getMany();

    for (const estande of estandes) {
      estande['estandeImagemId'] = estande.imagem?.id || null;
    }

    const totalPages = Math.ceil(total / limit);

    return {
      data: plainToInstance(EventoEstandes, estandes),
      totalItems: total,
      totalPages,
      currentPage: page,
      itemsPerPage: limit,
    };
  }

  async atualizar(
    id: string,
    updateEventoEstandesDto: UpdateEventoEstandesDto,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const estande = await queryRunner.manager.findOne(EventoEstandes, {
        where: { id },
        relations: ['evento', 'datas'],
      });

      if (!estande) {
        throw new BadRequestException(
          this.appI18n.t('web.ESTANDES.NAO_ENCONTRADO')
        );
      }

      const evento = estande.evento;

      if (!evento || evento.clienteId != organizador.clienteId) {
        throw new BadRequestException(
          this.appI18n.t('web.ESTANDES.ACESSO_NEGADO')
        );
      }

      estande.nome = updateEventoEstandesDto.nome ?? estande.nome;
      estande.descricao =
        updateEventoEstandesDto.descricao ?? estande.descricao;
      estande.lugarId = updateEventoEstandesDto.lugarId ?? estande.lugarId;
      estande.site = updateEventoEstandesDto.site ?? estande.site;
      estande.updatedBy = organizador.id;

      if (updateEventoEstandesDto.datas !== undefined) {
        await queryRunner.manager.delete(EventoEstandesDatas, {
          estandeId: estande.id,
        });

        estande.datas = updateEventoEstandesDto.datas.map((d) => {
          return this.eventoEstandesDatas.create({
            data: d,
            estandeId: estande.id,
          });
        });
      }

      await queryRunner.manager.save(estande);
      await queryRunner.commitTransaction();

      await this.eventoCacheService.invalidarCache(evento.id);
      return this.appI18n.t('web.ESTANDES.EDITADO_SUCESSO');
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async obtemEstande(id: string, clienteId: string): Promise<EventoEstandes> {
    const estande = await this.eventoEstandesRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['evento', 'imagem', 'datas', 'lugar'],
    });

    if (!estande) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.NAO_ENCONTRADO')
      );
    }

    if (clienteId != estande.evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.ACESSO_NEGADO')
      );
    }

    estande['estandeImagemId'] = estande.imagem?.id || null;

    return plainToInstance(EventoEstandes, estande);
  }

  async remover(
    id: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const estande = await this.eventoEstandesRepository.findOne({
      where: { id },
      relations: ['evento', 'imagem'],
    });

    if (!estande) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.NAO_POSSIVEL_EXCLUIR')
      );
    }

    if (estande.evento.clienteId !== organizador.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.ACESSO_NEGADO')
      );
    }

    if (estande.imagem) {
      if (estande.imagem.s3Key) {
        try {
          await this.s3Service.deleteImage(estande.imagem.s3Key);
        } catch (error) {
          console.error(
            `Erro ao deletar imagem S3 para o estande ${id}:`,
            error
          );
        }
      }
      await this.eventoEstandesImagem.remove(estande.imagem);
    }

    await this.eventoEstandesRepository.softRemove(estande);

    await this.eventoCacheService.invalidarCache(estande.eventoId);

    return this.appI18n.t('web.ESTANDES.EXCLUIDO_SUCESSO');
  }

  async adicionaImagemEstande(
    id: string,
    arquivo: Express.Multer.File,
    organizador: ClienteOrganizadores
  ) {
    const estande = await this.eventoEstandesRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['evento'],
    });

    if (!estande) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.NAO_ENCONTRADO')
      );
    }

    if (organizador.clienteId != estande.evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.ACESSO_NEGADO')
      );
    }

    const allowedMimeTypes = [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml',
    ];

    if (!allowedMimeTypes.includes(arquivo.mimetype)) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.ARQUIVO_INVALIDO')
      );
    }

    const fileName = `${this.cryptoService.generateRandomUUIID()}${path.extname(arquivo.originalname).toLowerCase()}`;
    const key = `${process.env.AWS_IMAGE_FOLDER_PREFIX}/estandes/${estande.evento.id}/${estande.id}/${fileName}`;

    await this.removeImagemEstande(id, organizador.clienteId);

    let imagem = await this.eventoEstandesImagem.findOne({
      where: { estandeId: id },
    });

    const s3Key = await this.s3Service.uploadImage(arquivo, key);
    const publicUrl = this.s3Service.getPublicUrl(s3Key);

    if (imagem) {
      imagem.url = publicUrl;
      imagem.s3Key = s3Key;
      imagem.fileName = fileName;
      imagem.fileSize = arquivo.size;
      imagem.mimeType = arquivo.mimetype;
      imagem.updatedBy = organizador.id;
      imagem.updatedAt = new Date();

      await this.eventoEstandesImagem.save(imagem);
    } else {
      imagem = await this.eventoEstandesImagem.save({
        url: publicUrl,
        s3Key: s3Key,
        fileName,
        fileSize: arquivo.size,
        mimeType: arquivo.mimetype,
        createdBy: organizador.id,
        updatedBy: organizador.id,
        estandeId: estande.id,
      });
    }

    await this.eventoCacheService.invalidarCache(estande.eventoId);
    return this.appI18n.t('web.ESTANDES.IMAGEM_ATUALIZADA');
  }

  async removeImagemEstande(id: string, clienteId: string) {
    const estande = await this.eventoEstandesRepository.findOne({
      where: { id, deletedAt: null },
      relations: ['evento'],
    });

    if (!estande) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.NAO_ENCONTRADO')
      );
    }

    if (clienteId != estande.evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.ACESSO_NEGADO')
      );
    }

    const imagem = await this.eventoEstandesImagem.findOne({
      where: { estandeId: estande.id },
    });

    if (!imagem) {
      return this.appI18n.t('web.ESTANDES.SEM_IMAGEM');
    }

    if (imagem.s3Key) {
      await this.s3Service.deleteImage(imagem.s3Key);
    }

    await this.eventoEstandesImagem.remove(imagem);
    await this.eventoCacheService.invalidarCache(estande.eventoId);

    return this.appI18n.t('web.ESTANDES.IMAGEM_REMOVIDA');
  }

  async getQrCodeEstande(
    estandeId: string,
    organizador: ClienteOrganizadores
  ): Promise<{ buffer: Buffer; filename: string }> {
    const estande = await this.eventoEstandesRepository.findOne({
      where: { id: estandeId, deletedAt: null },
      relations: ['evento'],
    });

    if (!estande) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.NAO_ENCONTRADO')
      );
    }

    if (estande.evento.clienteId !== organizador.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.ACESSO_NEGADO')
      );
    }

    // Nome do estande com rótulo
    const rotuloPdf = this.appI18n.t('web.ESTANDES.ROTULO_PDF');
    const fullTitle = `${rotuloPdf} | ${estande.nome}`;

    // O próprio ID do estande é usado como code no deep link
    const baseUrl = process.env.APP_DEEPLINK_URL;
    const checkinUrl = `${baseUrl}/checkin/estande?code=${estande.id}`;

    const qrCodeBuffer = await QRCode.toBuffer(checkinUrl, {
      type: 'png',
      width: 800,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: { dark: '#041D5E', light: '#FFFFFF' },
    });

    const doc = new PDFDocument({
      size: 'A4',
      margin: 0,
      info: {
        Title: `QR Code Check-in Estande: ${fullTitle}`,
        Author: 'myMobiConf',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    const endPromise = new Promise<Buffer>((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (err) => reject(err));
    });

    const A4_WIDTH = doc.page.width;
    const A4_HEIGHT = doc.page.height;
    const HEADER_HEIGHT = 75;
    const QR_SIZE = 220;
    const SPACING = 100;

    const FONT_PATH = path.resolve(
      process.cwd(),
      'src',
      'core',
      'fonts',
      'Mbkaos.ttf'
    );
    doc.registerFont('Mbkaos', FONT_PATH).font('Mbkaos');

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

    // Cálculo responsivo do nome do estande
    let nameFontSize = 38;
    const maxTextWidth = A4_WIDTH - 135; // Deixa 40 de margem de cada lado + 40 do ícone + 15 de espaçamento

    // Reduz o tamanho da fonte se o nome for muito longo
    while (
      doc.fontSize(nameFontSize).widthOfString(estande.nome) > maxTextWidth &&
      nameFontSize > 20
    ) {
      nameFontSize -= 2;
    }

    const nameHeight = doc.fontSize(nameFontSize).heightOfString(estande.nome, {
      width: maxTextWidth,
      align: 'left',
    });

    // Ajusta a altura da barra se o nome precisar de mais espaço (wrap)
    const TOP_BAR_HEIGHT = 60;
    const dynamicNameBarHeight = Math.max(TOP_BAR_HEIGHT, nameHeight + 20);

    // 1. Barra de Cima (Azul Escuro - Ícone + Nome)
    doc.rect(0, HEADER_HEIGHT, A4_WIDTH, dynamicNameBarHeight).fill('#041D5E'); 
    
    const iconSizeTop = 40;
    const measuredWidth = doc.fontSize(nameFontSize).widthOfString(estande.nome);
    const actualTextWidth = Math.min(measuredWidth, maxTextWidth);
    const topGroupWidth = iconSizeTop + 15 + actualTextWidth;
    const topGroupX = (A4_WIDTH - topGroupWidth) / 2;
    
    // Centro vertical da barra para alinhar ícone e texto
    const centerY = HEADER_HEIGHT + dynamicNameBarHeight / 2;

    // Ícone na barra de cima (Balcão) - Alinhado pelo centro
    doc.save()
      .translate(topGroupX, centerY - iconSizeTop / 2)
      .scale(iconSizeTop / 100)
      .fillColor('#FFFFFF')
      .rect(10, 50, 80, 40).fill()
      .rect(10, 0, 80, 15).fill()
      .rect(20, 15, 5, 35).fill()
      .rect(75, 15, 5, 35).fill()
      .restore();

    doc
      .fontSize(nameFontSize)
      .fillColor('#FFFFFF')
      .text(estande.nome, topGroupX + iconSizeTop + 15, centerY - nameHeight / 2, {
        width: actualTextWidth,
        align: 'left',
      });

    // 2. Rodapé no Final da Página (Escura - Apenas Texto)
    const FOOTER_BAR_HEIGHT = TOP_BAR_HEIGHT;
    const footerY = A4_HEIGHT - FOOTER_BAR_HEIGHT;
    doc.rect(0, footerY, A4_WIDTH, FOOTER_BAR_HEIGHT).fill('#041D5E');
    
    const labelText = this.appI18n.t('web.ESTANDES.ROTULO_PDF');
    const labelFontSize = 28;
    doc
      .fontSize(labelFontSize)
      .fillColor('#FFFFFF')
      .text(labelText, 0, footerY + (FOOTER_BAR_HEIGHT - labelFontSize) / 2 + 2, {
        align: 'center',
        width: A4_WIDTH
      });

    const contentStartY = HEADER_HEIGHT + dynamicNameBarHeight;
    const contentAreaHeight = A4_HEIGHT - contentStartY - FOOTER_BAR_HEIGHT;
    const textoInstrucao = this.appI18n.t('web.ESTANDES.INSTRUCAO_PDF');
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
    const buffer = await endPromise;
    const filename = `qrcode-${estande.nome.replace(/\s+/g, '-').toLowerCase()}.pdf`;

    return { buffer, filename };
  }

  async findOnePublic(estandeId: string): Promise<EventoEstandes> {
    return this.eventoEstandesRepository.findOne({
      where: { id: estandeId, deletedAt: null },
      relations: ['evento'],
    });
  }

  async exibirEstandeHtml(
    estandeId: string,
    organizador: ClienteOrganizadores
  ): Promise<string> {
    const estande = await this.findOnePublic(estandeId);

    if (!estande) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.NAO_ENCONTRADO')
      );
    }

    if (estande.evento.clienteId !== organizador.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.ESTANDES.ACESSO_NEGADO')
      );
    }

    const rotulo = this.appI18n.t('web.ESTANDES.ROTULO_PDF');
    const textoInstrucao = this.appI18n.t('web.ESTANDES.INSTRUCAO_PDF');

    const baseUrl = process.env.APP_DEEPLINK_URL;
    const checkinUrl = `${baseUrl}/checkin/estande?code=${estande.id}`;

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
    const localizacao = estande.evento?.nome ?? '';

    const iconSvg = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="display:inline-block;vertical-align:middle;margin-right:6px;">
        <path d="M4 19h16v2H4v-2zm16-6v4H4v-4h16zM20 3h-2v4H6V3H4v4H2v2h20V7h-2V3zM8 3h8v2H8V3z"/>
      </svg>
    `;

    return this.renderHtml({
      lang: 'pt',
      title: `${rotulo} | ${estande.nome}`,
      rotulo,
      name: estande.nome,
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
