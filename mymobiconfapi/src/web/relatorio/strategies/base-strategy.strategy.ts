import { Injectable, Logger } from '@nestjs/common';
import { IRelatorioStrategy } from '../interfaces/relatorio-strategy.interface';
import {
  RelatorioConfig,
  PaginacaoConfig,
} from '../interfaces/relatorio-config.interface';

@Injectable()
export abstract class BaseRelatorioStrategy implements IRelatorioStrategy {
  protected readonly logger = new Logger(this.constructor.name);

  protected readonly config: RelatorioConfig = {
    margemEsquerda: 50,
    larguraUtil: 500,
    margemSuperior: 50,
    margemInferior: 50,
  };

  protected readonly paginacao: PaginacaoConfig = {
    alturaMinimaParaNovaPagina: 100,
    espacamentoEntreSecoes: 15,
  };

  abstract gerarRelatorio(dados: any): Promise<Buffer>;

  protected configurarDocumento(doc: PDFKit.PDFDocument, metadata: any): void {
    doc.info = {
      Title: metadata.titulo || 'Relatório',
      Author: metadata.autor || 'Sistema',
      Subject: metadata.assunto || 'Relatório',
      Keywords: metadata.palavrasChave?.join(', ') || 'relatório',
      CreationDate: new Date(),
    };
  }

  protected adicionarLinhaSeparadora(doc: PDFKit.PDFDocument): void {
    const yPos = doc.y;
    doc
      .moveTo(this.config.margemEsquerda, yPos)
      .lineTo(this.config.margemEsquerda + this.config.larguraUtil, yPos)
      .strokeColor('#cccccc')
      .lineWidth(1)
      .stroke();
    doc.moveDown(0.8);
  }

  protected verificarEspacoPagina(
    doc: PDFKit.PDFDocument,
    alturaNecessaria: number
  ): boolean {
    return (
      doc.y + alturaNecessaria <= doc.page.height - this.config.margemInferior
    );
  }

  protected adicionarPaginaSeNecessario(
    doc: PDFKit.PDFDocument,
    alturaNecessaria: number
  ): void {
    if (!this.verificarEspacoPagina(doc, alturaNecessaria)) {
      doc.addPage();
      doc.y = this.config.margemSuperior;
    }
  }
}
