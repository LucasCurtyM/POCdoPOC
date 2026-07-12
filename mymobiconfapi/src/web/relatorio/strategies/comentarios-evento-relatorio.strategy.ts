import { Injectable } from '@nestjs/common';
import { BaseRelatorioStrategy } from './base-strategy.strategy';
import {
  ComentariosEventoDados,
  ComentariosPorDia,
  ComentarioItem,
} from '../interfaces/comentarios-evento-dados.interface';
import * as PDFKit from 'pdfkit';
import * as fs from 'fs';
import * as path from 'path';
import { IaService } from 'src/core/modules/ia/ia.service';

interface DiaComResumo {
  dia: string;
  totalComentariosDia: number;
  resumo: string;
  comentarios: ComentarioItem[];
}

@Injectable()
export class ComentariosEventoRelatorioStrategy extends BaseRelatorioStrategy {
  private readonly cores = {
    roxoFundo: '#f0e8ff',
    roxoBorda: '#7c0aba',
  };

  constructor(private readonly iaService: IaService) {
    super();
  }

  async gerarRelatorio(dados: ComentariosEventoDados): Promise<Buffer> {
    const diasComResumo = await this.processarResumosPorDia(
      dados.comentariosPorDia
    );

    return await this.criarDocumentoPdf(dados, diasComResumo);
  }

  private async processarResumosPorDia(
    dias: ComentariosPorDia[]
  ): Promise<DiaComResumo[]> {
    if (!dias || dias.length === 0) {
      return [];
    }

    const processamentoPromises: Promise<DiaComResumo>[] = [];

    for (const dia of dias) {
      const mensagens = dia.comentarios
        .map((c) => c.mensagem)
        .filter((m) => m && m.trim().length > 0);

      const promise = this.processarDiaIndividual(
        dia.dia,
        mensagens,
        dia.comentarios,
        dia.totalComentariosDia
      );
      processamentoPromises.push(promise);
    }

    const resultadosFinais: DiaComResumo[] = [];
    try {
      const resultados = await Promise.allSettled(processamentoPromises);
      resultados.forEach((result) => {
        if (result.status === 'fulfilled' && result.value) {
          resultadosFinais.push(result.value);
        }
      });
    } catch (error) {
      this.logger.error(
        `Erro no processamento em lote dos resumos: ${error.message}`
      );
    }
    return resultadosFinais;
  }

  private async processarDiaIndividual(
    dia: string,
    mensagens: string[],
    comentarios: ComentarioItem[],
    totalComentariosDia: number
  ): Promise<DiaComResumo> {
    let resumo: string;

    let timeoutId: NodeJS.Timeout;
    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('Timeout na IA')), 15000);
      });

      resumo = await Promise.race([
        this.iaService.gerarResumoArtigoPadrao(mensagens),
        timeoutPromise,
      ]);
    } catch (iaError) {
      console.log(iaError);
      this.logger.warn(
        `Fallback para resumo do dia ${dia}: ${iaError.message}`
      );
      resumo = this.gerarResumoFallback(mensagens);
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    }

    return {
      dia,
      totalComentariosDia,
      resumo,
      comentarios,
    };
  }

  private gerarResumoFallback(respostas: string[]): string {
    if (respostas.length === 0) {
      return 'Nenhum comentário fornecido para esta pergunta.';
    }
    if (respostas.length === 1) {
      const resposta = respostas[0];
      return `Única resposta recebida: "${resposta.substring(0, 150)}${
        resposta.length > 150 ? '...' : ''
      }"`;
    }
    return `Total de ${respostas.length} respostas recebidas. As opiniões variam entre os participantes, com diferentes perspectivas sobre o tema.`;
  }

  private async criarDocumentoPdf(
    dados: ComentariosEventoDados,
    diasComResumo: DiaComResumo[]
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFKit({
          margin: this.config.margemSuperior,
          size: 'A4',
          bufferPages: true,
        });

        const chunks: Buffer[] = [];
        doc.on('data', (chunk: Buffer) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (err: Error) => reject(err));

        this.adicionarCabecalho(doc, dados);
        this.adicionarSumario(doc, dados, diasComResumo);
        this.adicionarResumoEstatisticas(doc, dados);
        this.adicionarSecaoComentarios(doc, dados, diasComResumo);

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  private adicionarCabecalho(
    doc: PDFKit.PDFDocument,
    dados: ComentariosEventoDados
  ): void {
    // ... (O código do seu 'adicionarCabecalho' não muda) ...
    try {
      const logoPath = path.resolve(
        process.cwd(),
        'src',
        'web',
        'relatorio',
        'imagens',
        'logo.png'
      );
      if (fs.existsSync(logoPath)) {
        doc.image(logoPath, doc.page.width - 90, 35, {
          width: 50,
          align: 'right',
        });
      }
    } catch {
      this.logger?.warn?.('Logo não encontrada...');
    }
    doc.fontSize(20).font('Helvetica-Bold');
    doc.text(
      `Relatório de Comentários - ${dados.nomeEvento}`,
      this.config.margemEsquerda,
      40,
      {
        align: 'left',
        width: this.config.larguraUtil - 60,
      }
    );
    doc.moveDown(0.8);
    const numeroText = `${dados.totalComentarios} comentários`;
    doc.fontSize(11);
    const textWidth = doc.widthOfString(numeroText);
    const textHeight = 18;
    const yPosNumero = doc.y;
    (doc as any)
      .fillColor('#05226F')
      .roundedRect(
        this.config.margemEsquerda,
        yPosNumero,
        textWidth + 18,
        textHeight,
        6
      )
      .fill();
    doc
      .fillColor('#ffffff')
      .text(numeroText, this.config.margemEsquerda + 9, yPosNumero + 3);
    doc.fillColor('#000000');
    doc.y = yPosNumero + textHeight + 18;
    this.adicionarLinhaSeparadora(doc);
  }

  private adicionarSumario(
    doc: PDFKit.PDFDocument,
    dados: ComentariosEventoDados,
    diasComResumo: DiaComResumo[]
  ): void {
    doc.fontSize(16).font('Helvetica-Bold');
    doc.text('Sumário', this.config.margemEsquerda, doc.y);
    doc.moveDown(0.5);
    doc.fontSize(11).font('Helvetica');

    doc.fillColor('#05226F');
    doc.text('Resumo de Engajamento', this.config.margemEsquerda, doc.y, {
      underline: true,
    });
    (doc as any).goTo(
      this.config.margemEsquerda,
      doc.y,
      this.config.larguraUtil,
      12,
      'resumo_estatisticas'
    );
    doc.moveDown(0.2);

    // Link principal Comentários por Dia
    doc.text('Comentários por Dia', this.config.margemEsquerda, doc.y, {
      underline: true,
    });
    (doc as any).goTo(
      this.config.margemEsquerda,
      doc.y,
      this.config.larguraUtil,
      12,
      'secao_comentarios'
    );
    doc.moveDown(0.2);

    diasComResumo.forEach((dia, index) => {
      const destino = `dia_${index}`;
      const textoDia = `${dia.dia} (${dia.totalComentariosDia} ${
        dia.totalComentariosDia === 1 ? 'comentário' : 'comentários'
      })`;

      doc.fillColor('#05226F');
      doc.text(textoDia, this.config.margemEsquerda + 20, doc.y, {
        underline: true,
      });
      (doc as any).goTo(
        this.config.margemEsquerda + 20,
        doc.y,
        this.config.larguraUtil - 20,
        12,
        destino
      );
      doc.moveDown(0.2);
    });

    doc.fillColor('#000000');
    doc.moveDown(1);
    this.adicionarLinhaSeparadora(doc);
  }

  private adicionarResumoEstatisticas(
    doc: PDFKit.PDFDocument,
    dados: ComentariosEventoDados
  ): void {
    this.adicionarPaginaSeNecessario(doc, 150);
    (doc as any).addNamedDestination?.('resumo_estatisticas');
    doc.fontSize(16).font('Helvetica-Bold');
    doc.text('Resumo de Engajamento', this.config.margemEsquerda, doc.y);
    doc.moveDown(0.5);
    doc.fontSize(10).font('Helvetica-Oblique').fillColor('#6b7280');
    doc.text(
      'Estatísticas relevantes sobre a participação e o engajamento com os comentários do evento.',
      this.config.margemEsquerda,
      doc.y,
      { width: this.config.larguraUtil, align: 'left' }
    );
    doc.moveDown(0.8);
    const categoriaAltura = 35 + 1 * 30;
    const yPosAtual = doc.y;
    doc
      .fillColor(this.cores.roxoFundo)
      .roundedRect(
        this.config.margemEsquerda,
        yPosAtual,
        this.config.larguraUtil,
        categoriaAltura,
        6
      )
      .fill();
    doc
      .strokeColor(this.cores.roxoBorda)
      .lineWidth(1)
      .roundedRect(
        this.config.margemEsquerda,
        yPosAtual,
        this.config.larguraUtil,
        categoriaAltura,
        6
      )
      .stroke();
    doc.fillColor('#000000').fontSize(11).font('Helvetica-Bold');
    doc.text(
      'Utilização e Engajamento',
      this.config.margemEsquerda + 12,
      yPosAtual + 12
    );
    const yPosEstatisticas = yPosAtual + 35;
    const xCol1 = this.config.margemEsquerda + 12;
    const xCol2 = this.config.margemEsquerda + 12 + this.config.larguraUtil / 2;
    doc.fontSize(9).font('Helvetica').fillColor('#000000');
    doc.text('Participantes no Evento', xCol1, yPosEstatisticas, {
      width: this.config.larguraUtil / 2 - 20,
    });
    doc.fontSize(12).font('Helvetica-Bold');
    doc.text(dados.totalParticipantes.toString(), xCol1, yPosEstatisticas + 12);
    doc.fontSize(9).font('Helvetica').fillColor('#000000');
    doc.text('Comentários no Evento', xCol2, yPosEstatisticas, {
      width: this.config.larguraUtil / 2 - 20,
    });
    doc.fontSize(12).font('Helvetica-Bold');
    doc.text(dados.totalComentarios.toString(), xCol2, yPosEstatisticas + 12);
    doc.y = yPosAtual + categoriaAltura + 18;
    this.adicionarLinhaSeparadora(doc);
  }

  // 9. ATUALIZADO: 'adicionarSecaoComentarios' (recebe nova estrutura)
  private adicionarSecaoComentarios(
    doc: PDFKit.PDFDocument,
    dados: ComentariosEventoDados,
    diasComResumo: DiaComResumo[] // Recebe a nova estrutura
  ): void {
    this.adicionarPaginaSeNecessario(doc, 50);
    (doc as any).addNamedDestination?.('secao_comentarios');

    doc.fontSize(16).font('Helvetica-Bold');
    doc.text('Comentários por Dia', this.config.margemEsquerda, doc.y);
    doc.moveDown(1);

    diasComResumo.forEach((dia, index) => {
      this.adicionarPaginaSeNecessario(doc, 60);
      (doc as any).addNamedDestination?.(`dia_${index}`);

      const totalDia = dia.totalComentariosDia;
      const textoTituloDia = `${dia.dia} (${totalDia} ${
        totalDia === 1 ? 'comentário' : 'comentários'
      })`;

      doc
        .fillColor('#05226f')
        .rect(this.config.margemEsquerda, doc.y, this.config.larguraUtil, 28)
        .fill();
      doc.fillColor('#ffffff').fontSize(11).font('Helvetica-Bold');
      doc.text(textoTituloDia, this.config.margemEsquerda + 12, doc.y + 7);
      doc.y += 40;
      doc.fillColor('#000000');

      // Usa 'dia.resumo' (o resumo processado)
      if (dia.resumo && !dia.resumo.includes('Nenhum comentário')) {
        doc.fontSize(9).font('Helvetica-Oblique').fillColor('#6b7280');
        doc.text(
          'O resumo abaixo foi gerado por Inteligência Artificial para sintetizar os principais pontos dos comentários deste dia.',
          this.config.margemEsquerda + 15,
          doc.y,
          { width: this.config.larguraUtil - 30, align: 'left', lineGap: 2 }
        );
        doc.moveDown(0.5);

        doc.fontSize(10).font('Helvetica').fillColor('#000000');
        doc.text(dia.resumo, this.config.margemEsquerda + 15, doc.y, {
          // Usa dia.resumo
          width: this.config.larguraUtil - 30,
          align: 'justify',
          lineGap: 3,
        });
        doc.moveDown(1);
      }

      if (!dia.comentarios || dia.comentarios.length === 0) {
        // ... (código "sem comentários" não muda) ...
        doc.fontSize(11).font('Helvetica-Oblique');
        doc.text(
          'Sem comentários neste dia.',
          this.config.margemEsquerda + 15,
          doc.y
        );
        doc.moveDown(1);
      } else {
        if (dia.resumo && !dia.resumo.includes('Nenhum comentário')) {
          doc.fontSize(10).font('Helvetica-Bold');
          doc.text(
            'Todos os comentários:',
            this.config.margemEsquerda + 15,
            doc.y
          );
          doc.moveDown(0.5);
        }

        // Loop de comentários (não muda)
        dia.comentarios.forEach((comentario) => {
          this.adicionarPaginaSeNecessario(doc, 40);
          const tsWidth = 70;
          const msgWidth = this.config.larguraUtil - tsWidth - 15;
          const yStart = doc.y;

          doc.fontSize(11).font('Helvetica-Bold');
          doc.text(
            comentario.timestamp,
            this.config.margemEsquerda + 15,
            yStart,
            {
              width: tsWidth,
            }
          );

          doc.fontSize(11).font('Helvetica');
          doc.text(
            comentario.mensagem,
            this.config.margemEsquerda + 15 + tsWidth + 10,
            yStart,
            {
              width: msgWidth,
              lineGap: 4,
            }
          );

          const altura = Math.max(
            doc.heightOfString(comentario.timestamp, { width: tsWidth }),
            doc.heightOfString(comentario.mensagem, {
              width: msgWidth,
              lineGap: 4,
            })
          );

          doc.y = yStart + altura + 8;

          doc
            .save()
            .moveTo(this.config.margemEsquerda + 12, doc.y - 6)
            .lineTo(
              this.config.margemEsquerda + this.config.larguraUtil - 12,
              doc.y - 6
            )
            .lineWidth(0.4)
            .strokeColor('#e5e7eb')
            .stroke()
            .restore();

          doc.moveDown(0.2);
        });
      }

      doc.moveDown(0.8);
    });
  }

  protected adicionarLinhaSeparadora(doc: PDFKit.PDFDocument): void {
    const x1 = this.config.margemEsquerda;
    const x2 = this.config.margemEsquerda + this.config.larguraUtil;
    const y = doc.y + 6;
    doc
      .save()
      .moveTo(x1, y)
      .lineTo(x2, y)
      .lineWidth(0.8)
      .strokeColor('#e5e7eb')
      .stroke()
      .restore();
    doc.y = y + 12;
  }
}
