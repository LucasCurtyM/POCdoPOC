import { Injectable } from '@nestjs/common';
import * as PDFKit from 'pdfkit';
import * as fs from 'fs';
import * as path from 'path';
import { BaseRelatorioStrategy } from './base-strategy.strategy';

export interface EstandeRankingDados {
  nomeEvento: string;
  ranking: Array<{
    id: string;
    nome: string;
    totalVisitas: number;
  }>;
}

@Injectable()
export class EstandesRankingRelatorioStrategy extends BaseRelatorioStrategy {
  // Cores do tema de estandes e gamificação
  private readonly cores = {
    primary: '#05226f',
    primaryLight: '#e8edff',
    neutral: '#6b7280',
    gold: '#facc15',
    silver: '#cbd5e1',
    bronze: '#fdba74',
    backgroundLight: '#f8fafc',
    borderLight: '#e2e8f0',
  };

  async gerarRelatorio(dados: EstandeRankingDados): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFKit({
          margin: this.config.margemSuperior,
          size: 'A4',
          info: {
            Title: `Relatório de visitas em estande - ${dados.nomeEvento}`,
            Author: 'myMobiConf',
            Subject: 'Ranking de Estandes Visitados',
            Keywords: 'ranking, estandes, visitas, relatorio',
          },
          bufferPages: true,
        });

        const chunks: Buffer[] = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        // Adiciona cabeçalho e título
        this.adicionarCabecalho(doc, dados);

        // Adiciona a seção visual de Pódio dos Top 3
        this.adicionarPodioCampeoes(doc, dados.ranking);

        // Adiciona a listagem completa em formato de tabela com barra de engajamento
        this.adicionarTabelaRanking(doc, dados.ranking);

        // Adiciona numeração de páginas em todas as páginas geradas
        this.adicionarNumeracaoPaginas(doc);

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  private adicionarCabecalho(doc: PDFKit.PDFDocument, dados: EstandeRankingDados): void {
    // Tenta carregar a logo oficial myMobiConf
    try {
      let logoPath = path.resolve(
        process.cwd(),
        'src',
        'core',
        'image',
        'myMobiConf.png'
      );
      if (!fs.existsSync(logoPath)) {
        logoPath = path.resolve(
          process.cwd(),
          'src',
          'web',
          'relatorio',
          'imagens',
          'logo.png'
        );
      }

      if (fs.existsSync(logoPath)) {
        doc.image(logoPath, this.config.margemEsquerda, 35, {
          height: 32,
          width: 32,
        });
      }
    } catch (error) {
      // Ignora erro de carregamento da imagem e segue sem logo
    }

    // Título do Relatório
    doc.fontSize(16);
    doc.font('Helvetica-Bold');
    doc.fillColor(this.cores.primary);
    doc.text('Relatório de visitas em estande', this.config.margemEsquerda + 100, 35, {
      align: 'right',
      width: this.config.larguraUtil - 100,
    });

    // Subtítulo / Nome do Evento
    doc.fontSize(10);
    doc.font('Helvetica');
    doc.fillColor(this.cores.neutral);
    doc.text(`${dados.nomeEvento}`, this.config.margemEsquerda + 200, 52, {
      align: 'right',
      width: this.config.larguraUtil - 200,
    });

    // Data de Geração
    const dataGeracao = new Date().toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    doc.fontSize(8);
    doc.text(`Gerado em: ${dataGeracao}`, this.config.margemEsquerda + 200, 65, {
      align: 'right',
      width: this.config.larguraUtil - 200,
    });

    doc.y = 80;
    this.adicionarLinhaSeparadora(doc);
    doc.moveDown(0.5);
  }

  private adicionarPodioCampeoes(doc: PDFKit.PDFDocument, ranking: EstandeRankingDados['ranking']): void {
    doc.fontSize(14);
    doc.font('Helvetica-Bold');
    doc.fillColor('#000000');
    doc.text('Os mais visitados', this.config.margemEsquerda, doc.y);
    doc.moveDown(0.3);

    doc.fontSize(9);
    doc.font('Helvetica');
    doc.fillColor(this.cores.neutral);
    doc.text(
      'Os três estandes que mais engajaram os participantes e receberam mais check-ins durante o evento.',
      this.config.margemEsquerda,
      doc.y
    );
    doc.moveDown(1.5);

    // Se não houver nenhum estande visitado (apenas considera estandes com totalVisitas > 0)
    const rankingComVisitas = ranking ? ranking.filter((e) => e.totalVisitas > 0) : [];
    if (rankingComVisitas.length === 0) {
      doc.fontSize(11);
      doc.font('Helvetica');
      doc.fillColor('#000000');
      doc.text('Nenhum estande visitado até o momento.', this.config.margemEsquerda, doc.y + 20, {
        align: 'center',
      });
      doc.moveDown(2);
      return;
    }

    // Mapeia posições do pódio de forma estilizada com base em tiers de visitas distintos
    const primeiro = rankingComVisitas[0];
    const segundo = rankingComVisitas.find((e) => e.totalVisitas < primeiro.totalVisitas) || null;
    const terceiro = (segundo && rankingComVisitas.find((e) => e.totalVisitas < segundo.totalVisitas)) || null;

    // Detecta se há algum empate nas primeiras posições de pódio
    const temEmpateNoPodio =
      (rankingComVisitas.filter((e) => e.totalVisitas === primeiro?.totalVisitas).length > 1) ||
      (segundo && rankingComVisitas.filter((e) => e.totalVisitas === segundo.totalVisitas).length > 1) ||
      (terceiro && rankingComVisitas.filter((e) => e.totalVisitas === terceiro.totalVisitas).length > 1);

    const basePodioY = doc.y + 150; // Linha de base do pódio
    const colWidth = 110;
    const spacing = 20;

    // Coordenadas X centrais
    const centroX = this.config.margemEsquerda + this.config.larguraUtil / 2;
    
    // Coordenadas X para as 3 colunas do pódio
    const xPrimeiro = centroX - colWidth / 2;
    const xSegundo = xPrimeiro - colWidth - spacing;
    const xTerceiro = xPrimeiro + colWidth + spacing;

    // Desenha 2º Lugar (Esquerda)
    if (segundo) {
      const hSegundo = 80;
      const ySegundo = basePodioY - hSegundo;
      
      // Box do pedestal
      doc
        .fillColor(this.cores.silver)
        .roundedRect(xSegundo, ySegundo, colWidth, hSegundo, 6)
        .fill();

      // Badge de posição
      doc
        .fillColor('#ffffff')
        .circle(xSegundo + colWidth / 2, ySegundo + 25, 15)
        .fill();
      doc
        .fillColor(this.cores.primary)
        .fontSize(14)
        .font('Helvetica-Bold')
        .text('2', xSegundo, ySegundo + 18, { align: 'center', width: colWidth });

      // Dados do estande acima do pedestal
      doc
        .fillColor('#000000')
        .fontSize(10)
        .font('Helvetica-Bold')
        .text(segundo.nome, xSegundo - 10, ySegundo - 36, {
          align: 'center',
          width: colWidth + 20,
          height: 24,
        });

      // Total de Visitas
      doc
        .fillColor(this.cores.neutral)
        .fontSize(9)
        .font('Helvetica')
        .text(`${segundo.totalVisitas} visitas`, xSegundo, ySegundo - 12, {
          align: 'center',
          width: colWidth,
        });
    }

    // Desenha 1º Lugar (Centro) - O mais alto e destacado
    if (primeiro) {
      const hPrimeiro = 120;
      const yPrimeiro = basePodioY - hPrimeiro;

      // Box do pedestal
      doc
        .fillColor(this.cores.gold)
        .roundedRect(xPrimeiro, yPrimeiro, colWidth, hPrimeiro, 6)
        .fill();

      // Badge de posição
      doc
        .fillColor('#ffffff')
        .circle(xPrimeiro + colWidth / 2, yPrimeiro + 30, 20)
        .fill();
      doc
        .fillColor(this.cores.primary)
        .fontSize(18)
        .font('Helvetica-Bold')
        .text('1', xPrimeiro, yPrimeiro + 21, { align: 'center', width: colWidth });

      // Dados do estande acima do pedestal
      doc
        .fillColor('#000000')
        .fontSize(11)
        .font('Helvetica-Bold')
        .text(primeiro.nome, xPrimeiro - 10, yPrimeiro - 38, {
          align: 'center',
          width: colWidth + 20,
          height: 24,
        });

      // Total de Visitas
      doc
        .fillColor(this.cores.neutral)
        .fontSize(9)
        .font('Helvetica')
        .text(`${primeiro.totalVisitas} visitas`, xPrimeiro, yPrimeiro - 14, {
          align: 'center',
          width: colWidth,
        });
    }

    // Desenha 3º Lugar (Direita)
    if (terceiro) {
      const hTerceiro = 60;
      const yTerceiro = basePodioY - hTerceiro;

      // Box do pedestal
      doc
        .fillColor(this.cores.bronze)
        .roundedRect(xTerceiro, yTerceiro, colWidth, hTerceiro, 6)
        .fill();

      // Badge de posição
      doc
        .fillColor('#ffffff')
        .circle(xTerceiro + colWidth / 2, yTerceiro + 20, 12)
        .fill();
      doc
        .fillColor(this.cores.primary)
        .fontSize(11)
        .font('Helvetica-Bold')
        .text('3', xTerceiro, yTerceiro + 15, { align: 'center', width: colWidth });

      // Dados do estande acima do pedestal
      doc
        .fillColor('#000000')
        .fontSize(10)
        .font('Helvetica-Bold')
        .text(terceiro.nome, xTerceiro - 10, yTerceiro - 36, {
          align: 'center',
          width: colWidth + 20,
          height: 24,
        });

      // Total de Visitas
      doc
        .fillColor(this.cores.neutral)
        .fontSize(9)
        .font('Helvetica')
        .text(`${terceiro.totalVisitas} visitas`, xTerceiro, yTerceiro - 12, {
          align: 'center',
          width: colWidth,
        });
    }

    // Linha de base para ancorar o pódio
    doc
      .moveTo(this.config.margemEsquerda, basePodioY)
      .lineTo(this.config.margemEsquerda + this.config.larguraUtil, basePodioY)
      .strokeColor(this.cores.primary)
      .lineWidth(2)
      .stroke();

    doc.y = basePodioY + 12;

    // Se houver empates nas posições superiores, renderiza nota explicativa
    if (temEmpateNoPodio) {
      doc.fontSize(8.5);
      doc.font('Helvetica-Bold');
      doc.fillColor(this.cores.primary);
      doc.text(
        '* Ocorreu um empate nas posições do pódio. Recomendamos visualizar a Classificação Completa abaixo para conferir todos os detalhes e empates.',
        this.config.margemEsquerda,
        doc.y,
        {
          width: this.config.larguraUtil,
          align: 'center',
        }
      );
      doc.moveDown(0.5);
    }

    doc.y = doc.y + 10;
    this.adicionarLinhaSeparadora(doc);
    doc.moveDown(0.3);
  }

  private adicionarTabelaRanking(doc: PDFKit.PDFDocument, ranking: EstandeRankingDados['ranking']): void {
    // Forçar nova página se o espaço for curto
    if (doc.y > 600) {
      doc.addPage();
    }

    doc.fontSize(12);
    doc.font('Helvetica-Bold');
    doc.fillColor('#000000');
    doc.text('Classificação Completa dos Estandes', this.config.margemEsquerda, doc.y);
    doc.moveDown(0.5);

    // Cabeçalho da Tabela
    const yHeader = doc.y;
    const colPosWidth = 50;
    const colNomeWidth = 250;
    const colVisitasWidth = 80;
    const colEngajamentoWidth = 120;

    doc
      .fillColor(this.cores.primaryLight)
      .rect(this.config.margemEsquerda, yHeader, this.config.larguraUtil, 20)
      .fill();

    doc.fontSize(9);
    doc.font('Helvetica-Bold');
    doc.fillColor(this.cores.primary);

    doc.text('Posição', this.config.margemEsquerda + 8, yHeader + 6);
    doc.text('Nome do Estande', this.config.margemEsquerda + colPosWidth, yHeader + 6);
    doc.text('Check-ins', this.config.margemEsquerda + colPosWidth + colNomeWidth, yHeader + 6, {
      width: colVisitasWidth,
      align: 'center',
    });
    doc.text('Engajamento Visual', this.config.margemEsquerda + colPosWidth + colNomeWidth + colVisitasWidth, yHeader + 6);

    doc.y = yHeader + 20;

    if (!ranking || ranking.length === 0) {
      doc.fontSize(10);
      doc.font('Helvetica');
      doc.fillColor('#000000');
      doc.text('Sem dados de classificação.', this.config.margemEsquerda + 10, doc.y + 10);
      return;
    }

    // Visitados max para calcular a barra de progresso
    const maxVisitas = ranking[0].totalVisitas || 1;

    ranking.forEach((estande, index) => {
      // Verifica espaço para a próxima linha da tabela
      if (doc.y > doc.page.height - this.config.margemInferior - 25) {
        doc.addPage();
        
        // Reimprime cabeçalho da tabela na nova página
        const yNewHeader = doc.y;
        doc
          .fillColor(this.cores.primaryLight)
          .rect(this.config.margemEsquerda, yNewHeader, this.config.larguraUtil, 20)
          .fill();

        doc.fontSize(9);
        doc.font('Helvetica-Bold');
        doc.fillColor(this.cores.primary);
        doc.text('Posição', this.config.margemEsquerda + 8, yNewHeader + 6);
        doc.text('Nome do Estande', this.config.margemEsquerda + colPosWidth, yNewHeader + 6);
        doc.text('Check-ins', this.config.margemEsquerda + colPosWidth + colNomeWidth, yNewHeader + 6, {
          width: colVisitasWidth,
          align: 'center',
        });
        doc.text('Engajamento Visual', this.config.margemEsquerda + colPosWidth + colNomeWidth + colVisitasWidth, yNewHeader + 6);

        doc.y = yNewHeader + 20;
      }

      const yRow = doc.y;
      const posText = `${index + 1}º`;

      // Linha zebra para tabela
      if (index % 2 === 1) {
        doc
          .fillColor(this.cores.backgroundLight)
          .rect(this.config.margemEsquerda, yRow, this.config.larguraUtil, 22)
          .fill();
      }

      // Linha separadora
      doc
        .moveTo(this.config.margemEsquerda, yRow + 22)
        .lineTo(this.config.margemEsquerda + this.config.larguraUtil, yRow + 22)
        .strokeColor(this.cores.borderLight)
        .lineWidth(0.5)
        .stroke();

      // Escreve os dados
      doc.fontSize(9);
      doc.font(index < 3 ? 'Helvetica-Bold' : 'Helvetica');
      doc.fillColor('#000000');

      // Posição
      doc.text(posText, this.config.margemEsquerda + 10, yRow + 6);

      // Nome do Estande
      doc.text(estande.nome, this.config.margemEsquerda + colPosWidth, yRow + 6, {
        width: colNomeWidth - 10,
        height: 12,
        ellipsis: true,
      });

      // Total de Visitas
      doc.text(estande.totalVisitas.toString(), this.config.margemEsquerda + colPosWidth + colNomeWidth, yRow + 6, {
        width: colVisitasWidth,
        align: 'center',
      });

      // Barra de Engajamento Visual (Dashboard interativo / "layout animado")
      const barMaxWidth = colEngajamentoWidth - 20;
      const barWidth = Math.max(2, (estande.totalVisitas / maxVisitas) * barMaxWidth);
      const barX = this.config.margemEsquerda + colPosWidth + colNomeWidth + colVisitasWidth + 5;
      const barY = yRow + 6;

      // Fundo da barra
      doc
        .fillColor(this.cores.borderLight)
        .roundedRect(barX, barY, barMaxWidth, 10, 4)
        .fill();

      // Preenchimento da barra de progresso
      let barColor = this.cores.primary;
      const rankingComVisitas = ranking.filter((e) => e.totalVisitas > 0);
      const primeiro = rankingComVisitas[0] || null;
      const segundo = (primeiro && rankingComVisitas.find((e) => e.totalVisitas < primeiro.totalVisitas)) || null;
      const terceiro = (segundo && rankingComVisitas.find((e) => e.totalVisitas < segundo.totalVisitas)) || null;

      if (primeiro && estande.totalVisitas === primeiro.totalVisitas && estande.totalVisitas > 0) {
        barColor = this.cores.gold;
      } else if (segundo && estande.totalVisitas === segundo.totalVisitas && estande.totalVisitas > 0) {
        barColor = this.cores.silver;
      } else if (terceiro && estande.totalVisitas === terceiro.totalVisitas && estande.totalVisitas > 0) {
        barColor = this.cores.bronze;
      }

      doc
        .fillColor(barColor)
        .roundedRect(barX, barY, barWidth, 10, 4)
        .fill();

      doc.y = yRow + 22;
    });
  }

  private adicionarNumeracaoPaginas(doc: PDFKit.PDFDocument): void {
    const pages = (doc as any).bufferedPageRange();
    for (let i = 0; i < pages.count; i++) {
      doc.switchToPage(i);
      
      // Temporariamente remove a margem inferior para evitar criação de páginas extras
      const oldBottomMargin = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;

      // Linha divisória no rodapé
      doc
        .moveTo(this.config.margemEsquerda, doc.page.height - 40)
        .lineTo(this.config.margemEsquerda + this.config.larguraUtil, doc.page.height - 40)
        .strokeColor(this.cores.borderLight)
        .lineWidth(0.5)
        .stroke();

      // Texto do Rodapé
      doc.fontSize(8);
      doc.fillColor(this.cores.neutral);
      doc.font('Helvetica');
      
      doc.text(
        'myMobiConf',
        this.config.margemEsquerda,
        doc.page.height - 32
      );

      doc.text(
        `Página ${i + 1} de ${pages.count}`,
        this.config.margemEsquerda + this.config.larguraUtil - 100,
        doc.page.height - 32,
        { align: 'right', width: 100 }
      );

      // Restaura a margem inferior original
      doc.page.margins.bottom = oldBottomMargin;
    }
  }
}
