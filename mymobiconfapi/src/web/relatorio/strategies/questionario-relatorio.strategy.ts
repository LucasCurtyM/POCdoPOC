import { Injectable, BadRequestException } from '@nestjs/common';
import { BaseRelatorioStrategy } from './base-strategy.strategy';
import { EstatisticaService } from '../../estatisticas/estatisticas.service';
import { GraficoService } from '../services/grafico.service';
import * as PDFKit from 'pdfkit';
import * as fs from 'fs';
import * as path from 'path';
import { IaService } from 'src/core/modules/ia/ia.service';

interface PerguntaAbertaComResumo {
  pergunta: string;
  resumo: string;
  respostas: string[];
}

interface OpcaoPerguntaFechada {
  [key: string]: string;
}

interface PerguntaFechada {
  [key: string]: OpcaoPerguntaFechada[];
}

interface DadosQuestionario {
  nome: string;
  numeroDeRespostas: number;
  porcentagemPorPerguntaFechada: PerguntaFechada[];
  respostasPorPerguntaAberta: any[];
  respostasPorPerguntaFechada?: any[];
}

@Injectable()
export class QuestionarioRelatorioStrategy extends BaseRelatorioStrategy {
  private readonly larguraGrafico = 420;
  private readonly alturaGrafico = 240;
  private readonly larguraGraficoGrande = 480;
  private readonly alturaGraficoGrande = 320;
  private readonly maxOpcoesParaLayoutNormal = 9;

  constructor(
    private readonly estatisticasService: EstatisticaService,
    private readonly iaService: IaService,
    private readonly graficoService: GraficoService
  ) {
    super();
  }

  async gerarRelatorio(dados: any): Promise<Buffer> {
    if (dados.numeroDeRespostas === 0) {
      throw new BadRequestException(
        'Questionário não possui respostas para gerar relatório'
      );
    }

    const perguntasAbertasComResumo = await this.processarPerguntasAbertas(
      dados.respostasPorPerguntaAberta
    );

    return await this.criarDocumentoPdf(dados, perguntasAbertasComResumo);
  }

  private async processarPerguntasAbertas(
    respostasPorPerguntaAberta: any[]
  ): Promise<PerguntaAbertaComResumo[]> {
    if (
      !respostasPorPerguntaAberta ||
      respostasPorPerguntaAberta.length === 0
    ) {
      return [];
    }

    const perguntasAbertasComResumo: PerguntaAbertaComResumo[] = [];
    const processamentoPromises = [];

    for (const perguntaAberta of respostasPorPerguntaAberta) {
      try {
        const [pergunta, respostas] = Object.entries(perguntaAberta)[0];

        const respostasParaAnalise = Array.isArray(respostas)
          ? respostas
          : [String(respostas)];

        const respostasParaExibicao = respostasParaAnalise.slice(0, 20);

        const promise = this.processarPerguntaIndividual(
          pergunta,
          respostasParaAnalise
        ).then((resultado) => ({
          ...resultado,
          respostas: respostasParaExibicao,
        }));

        processamentoPromises.push(promise);
      } catch (error) {
        this.logger.error(`Erro ao preparar pergunta: ${error.message}`);
      }
    }

    try {
      const resultados = await Promise.allSettled(processamentoPromises);
      resultados.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value) {
          perguntasAbertasComResumo.push(result.value);
        }
      });
    } catch (error) {
      this.logger.error(`Erro no processamento em lote: ${error.message}`);
    }

    return perguntasAbertasComResumo;
  }

  private async processarPerguntaIndividual(
    pergunta: string,
    respostasTexto: string[]
  ): Promise<PerguntaAbertaComResumo> {
    let resumo: string;

    let timeoutId: NodeJS.Timeout;
    try {
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('Timeout na IA')), 15000);
      });

      resumo = await Promise.race([
        this.iaService.resumirRespostasAbertas(pergunta, respostasTexto),
        timeoutPromise,
      ]);
    } catch (iaError) {
      console.log(iaError);
      this.logger.warn(
        `Fallback para resumo da pergunta ${pergunta}: ${iaError.message}`
      );
      resumo = this.gerarResumoFallback(respostasTexto);
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    }

    return {
      pergunta,
      resumo,
      respostas: respostasTexto,
    };
  }

  private gerarResumoFallback(respostas: string[]): string {
    if (respostas.length === 0) {
      return 'Nenhuma resposta fornecida para esta pergunta.';
    }

    if (respostas.length === 1) {
      const resposta = respostas[0];
      return `Única resposta recebida: "${resposta.substring(0, 150)}${resposta.length > 150 ? '...' : ''}"`;
    }

    return `Total de ${respostas.length} respostas recebidas. As opiniões variam entre os participantes, com diferentes perspectivas sobre o tema.`;
  }

  private async criarDocumentoPdf(
    dados: DadosQuestionario,
    perguntasAbertasComResumo: PerguntaAbertaComResumo[]
  ): Promise<Buffer> {
    return new Promise(async (resolve, reject) => {
      try {
        const doc = new PDFKit({
          margin: this.config.margemSuperior,
          size: 'A4',
          info: {
            Title: `Relatório de ${dados.nome}`,
            Author: 'Sistema de Questionários',
            Subject: 'Relatório de Respostas',
            Keywords: 'questionário, relatório, respostas',
          },
          bufferPages: true,
        });

        const chunks: Buffer[] = [];

        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        this.adicionarCabecalho(doc, dados);
        this.adicionarSumario(doc, dados, perguntasAbertasComResumo);
        await this.adicionarPerguntasFechadas(doc, dados);
        await this.adicionarPerguntasAbertas(
          doc,
          dados,
          perguntasAbertasComResumo
        );

        doc.end();
      } catch (error) {
        this.logger.error(`Erro ao criar documento PDF: ${error.message}`);
        reject(error);
      }
    });
  }

  private adicionarCabecalho(
    doc: PDFKit.PDFDocument,
    dados: DadosQuestionario
  ): void {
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
    } catch (error) {
      this.logger.warn('Logo não encontrada, continuando sem ela...');
    }

    doc.fontSize(20);
    doc.font('Helvetica-Bold');
    doc.text(`Relatório de ${dados.nome}`, this.config.margemEsquerda, 40, {
      align: 'left',
      width: this.config.larguraUtil - 60,
    });

    doc.moveDown(0.8);

    doc.fontSize(12);
    doc.font('Helvetica');

    const numeroText = `${dados.numeroDeRespostas} respostas`;
    const textWidth = doc.widthOfString(numeroText);
    const textHeight = 18;

    const yPosNumero = doc.y;

    doc
      .fillColor('#05226F')
      .roundedRect(
        this.config.margemEsquerda,
        yPosNumero,
        textWidth + 20,
        textHeight,
        5
      )
      .fill();

    doc
      .fillColor('#ffffff')
      .text(numeroText, this.config.margemEsquerda + 10, yPosNumero + 3);

    doc.fillColor('#000000');

    doc.y = yPosNumero + textHeight + 20;

    this.adicionarLinhaSeparadora(doc);
  }

  private adicionarSumario(
    doc: PDFKit.PDFDocument,
    dados: DadosQuestionario,
    perguntasAbertas: PerguntaAbertaComResumo[]
  ): void {
    if (doc.y > 300) {
      doc.addPage();
      doc.y = this.config.margemSuperior;
    } else {
      doc.y = Math.max(doc.y, this.config.margemSuperior);
    }

    doc.fontSize(16);
    doc.font('Helvetica-Bold');
    doc.text('Sumário', this.config.margemEsquerda, doc.y);
    doc.moveDown();

    const todasPerguntas = [
      ...dados.porcentagemPorPerguntaFechada.map(
        (item: PerguntaFechada) => Object.keys(item)[0]
      ),
      ...perguntasAbertas.map((p) => p.pergunta),
    ];

    doc.fontSize(11);
    doc.font('Helvetica');

    todasPerguntas.forEach((pergunta, index) => {
      const yPos = doc.y;

      doc.text(`${index + 1}.`, this.config.margemEsquerda, yPos);
      doc.fillColor('#34495e');

      const textoResumido =
        pergunta.length > 80 ? pergunta.substring(0, 80) + '...' : pergunta;

      doc.text(textoResumido, this.config.margemEsquerda + 20, yPos, {
        width: this.config.larguraUtil - 20,
        underline: true,
      });

      doc.goTo(
        this.config.margemEsquerda + 20,
        yPos,
        this.config.larguraUtil - 20,
        12,
        `pergunta_${index + 1}`
      );

      doc.fillColor('#000000');
      doc.moveDown(0.25);
    });

    doc.moveDown(0.5);
    this.adicionarLinhaSeparadora(doc);

    doc.fontSize(12);
    doc.font('Helvetica-Bold');
    doc.text('Sobre Este Relatório', this.config.margemEsquerda, doc.y);
    doc.moveDown(0.5);

    doc.fontSize(11);
    doc.font('Helvetica');
    doc.fillColor('#333333');

    const textoExplicativo = `Este relatório foi gerado automaticamente com base nas respostas coletadas no questionário. Ele apresenta uma análise detalhadas das percepções e opiniões dos participantes, organizada em duas seções principais:

• Perguntas Fechadas: Apresentadas com gráficos de pizza que mostram a distribuição percentual das respostas para cada opção disponível.
• Perguntas Abertas: Incluem um resumo inteligente das respostas textuais e uma seleção dos comentários dos participantes.

Limitações e Considerações Importantes:

• As análises são baseadas exclusivamente nas respostas fornecidas pelos participantes.
• Os resumos das respostas abertas são gerados automaticamente e devem ser interpretados considerando o contexto específico da pesquisa.
• As respostas para as seleções são feitas de forma aleatória. São exibidas apenas 10 respostas por pergunta. Para conferir todas as respostas abra o documento CSV anexado a este relatório.
• Para diagnósticos profundos ou tomada de decisão crítica, recomenda-se análise qualitativa complementar por especialistas da área.
• A representatividade dos resultados está diretamente relacionada ao número de respostas coletadas.
• O restante das respostas está disponível separadamente em arquivo CSV.`;

    doc.text(textoExplicativo, this.config.margemEsquerda, doc.y, {
      width: this.config.larguraUtil,
      align: 'justify',
      lineGap: 3,
    });

    const alturaTexto = doc.heightOfString(textoExplicativo, {
      width: this.config.larguraUtil,
      lineGap: 3,
    });
    doc.y += alturaTexto + 10;

    doc.moveDown(0.3);
    doc.addPage();
    doc.y = this.config.margemSuperior;
  }

  private async adicionarPerguntasFechadas(
    doc: PDFKit.PDFDocument,
    dados: DadosQuestionario
  ): Promise<void> {
    let perguntaIndex = 1;

    for (const item of dados.porcentagemPorPerguntaFechada.slice(0, 10)) {
      const [pergunta, opcoes] = Object.entries(item)[0];
      const opcoesArray = opcoes as OpcaoPerguntaFechada[];

      const usaLayoutGrande =
        opcoesArray.length > this.maxOpcoesParaLayoutNormal;

      const alturaNecessaria = this.calcularAlturaTotalPergunta(
        usaLayoutGrande,
        pergunta,
        opcoesArray
      );

      if (!this.cabeNaPaginaAtual(doc, alturaNecessaria)) {
        doc.addPage();
        doc.y = this.config.margemSuperior;
      }

      if (usaLayoutGrande) {
        await this.adicionarPerguntaFechadaGrande(
          doc,
          perguntaIndex,
          pergunta,
          opcoesArray
        );
      } else {
        await this.adicionarPerguntaFechadaNormal(
          doc,
          perguntaIndex,
          pergunta,
          opcoesArray
        );
      }

      perguntaIndex++;
    }

    if (doc.y > 100) {
      doc.addPage();
    }
    doc.y = this.config.margemSuperior;
  }

  private calcularAlturaTotalPergunta(
    usaLayoutGrande: boolean,
    pergunta: string,
    opcoesArray: OpcaoPerguntaFechada[]
  ): number {
    if (usaLayoutGrande) {
      const alturaTitulo = 40;
      const alturaGrafico = this.alturaGraficoGrande;
      const alturaLegenda = this.calcularAlturaLegenda(opcoesArray.length);
      return alturaTitulo + alturaGrafico + alturaLegenda + 50;
    } else {
      const alturaTitulo = 30;
      const alturaGrafico = this.alturaGrafico;
      const alturaLegenda = this.calcularAlturaLegenda(opcoesArray.length);
      const espacamento = 20;
      return alturaTitulo + alturaGrafico + alturaLegenda + espacamento;
    }
  }

  private calcularAlturaLegenda(numOpcoes: number): number {
    let numColunas;
    if (numOpcoes > 15) {
      numColunas = 4;
    } else if (numOpcoes > 10) {
      numColunas = 3;
    } else if (numOpcoes > 5) {
      numColunas = 2;
    } else {
      numColunas = 1;
    }

    const itemsPorColuna = Math.ceil(numOpcoes / numColunas);
    const alturaPorItem = 12;
    return itemsPorColuna * alturaPorItem + 20;
  }

  private cabeNaPaginaAtual(
    doc: PDFKit.PDFDocument,
    alturaNecessaria: number
  ): boolean {
    const alturaDisponivel =
      doc.page.height - doc.y - this.config.margemInferior;
    return alturaNecessaria <= alturaDisponivel;
  }

  private async adicionarPerguntaFechadaGrande(
    doc: PDFKit.PDFDocument,
    perguntaIndex: number,
    pergunta: string,
    opcoesArray: OpcaoPerguntaFechada[]
  ): Promise<void> {
    if (doc.y > 50) {
      doc.addPage();
    }
    doc.y = this.config.margemSuperior;

    doc.addNamedDestination(`pergunta_${perguntaIndex}`);

    doc.fontSize(16);
    doc.font('Helvetica-Bold');
    doc.text(
      `${perguntaIndex}. ${pergunta}`,
      this.config.margemEsquerda,
      doc.y,
      {
        width: this.config.larguraUtil,
        align: 'left',
      }
    );
    doc.moveDown(0.5);

    try {
      const { graficoBuffer, legendaItems } =
        await this.graficoService.gerarGraficoPizza(opcoesArray);

      if (graficoBuffer && graficoBuffer.length > 1000) {
        const xPosGrafico = (doc.page.width - this.larguraGraficoGrande) / 2;
        const yPosGrafico = doc.y;

        doc.image(graficoBuffer, xPosGrafico, yPosGrafico, {
          width: this.larguraGraficoGrande,
          height: this.alturaGraficoGrande,
        });

        const yPosLegenda = yPosGrafico + this.alturaGraficoGrande + 20;
        const alturaLegenda = this.calcularAlturaLegenda(legendaItems.length);

        if (yPosLegenda + alturaLegenda > doc.page.height - 50) {
          doc.addPage();
          doc.y = this.config.margemSuperior;
          this.adicionarLegendaOtimizada(doc, legendaItems, doc.y);
        } else {
          this.adicionarLegendaOtimizada(doc, legendaItems, yPosLegenda);
        }
      } else {
        this.adicionarListaTextoFallback(doc, opcoesArray);
      }
    } catch (error) {
      this.logger.error(`Erro ao gerar gráfico: ${error.message}`);
      this.adicionarListaTextoFallback(doc, opcoesArray);
    }

    doc.y = doc.page.height - 50;
  }

  private async adicionarPerguntaFechadaNormal(
    doc: PDFKit.PDFDocument,
    perguntaIndex: number,
    pergunta: string,
    opcoesArray: OpcaoPerguntaFechada[]
  ): Promise<void> {
    const yInicial = doc.y;

    doc.addNamedDestination(`pergunta_${perguntaIndex}`);

    doc.fontSize(16);
    doc.font('Helvetica-Bold');
    doc.text(
      `${perguntaIndex}. ${pergunta}`,
      this.config.margemEsquerda,
      doc.y,
      {
        width: this.config.larguraUtil,
        align: 'left',
      }
    );
    doc.moveDown(0.3);

    try {
      const { graficoBuffer, legendaItems } =
        await this.graficoService.gerarGraficoPizza(opcoesArray);

      if (graficoBuffer && graficoBuffer.length > 1000) {
        if (doc.y + this.alturaGrafico > doc.page.height - 100) {
          doc.addPage();
          doc.y = this.config.margemSuperior;
          doc.fontSize(16);
          doc.font('Helvetica-Bold');
          doc.text(
            `${perguntaIndex}. ${pergunta}`,
            this.config.margemEsquerda,
            doc.y,
            {
              width: this.config.larguraUtil,
              align: 'left',
            }
          );
          doc.moveDown(0.3);
        }

        const xPosGrafico = (doc.page.width - this.larguraGrafico) / 2;
        const yPosGrafico = doc.y;

        doc.image(graficoBuffer, xPosGrafico, yPosGrafico, {
          width: this.larguraGrafico,
          height: this.alturaGrafico,
        });

        const yPosLegenda = yPosGrafico + this.alturaGrafico + 10;
        const alturaLegenda = this.calcularAlturaLegenda(legendaItems.length);

        if (yPosLegenda + alturaLegenda > doc.page.height - 50) {
          doc.addPage();
          doc.y = this.config.margemSuperior;
          this.adicionarLegendaCompactaFinal(doc, legendaItems);
          doc.y = doc.page.height - 50;
        } else {
          doc.y = yPosLegenda;
          this.adicionarLegendaCompactaFinal(doc, legendaItems);
        }
      } else {
        this.adicionarListaTextoFallback(doc, opcoesArray);
      }
    } catch (error) {
      this.logger.error(`Erro ao gerar gráfico: ${error.message}`);
      this.adicionarListaTextoFallback(doc, opcoesArray);
    }

    if (doc.y < doc.page.height - 80) {
      doc.moveDown(0.5);
    }
  }

  private adicionarLegendaOtimizada(
    doc: PDFKit.PDFDocument,
    legendaItems: { color: string; label: string; percentual: string }[],
    yInicial: number
  ): void {
    doc.fontSize(9);
    doc.font('Helvetica');

    const larguraTotal = this.config.larguraUtil;

    let numColunas;
    if (legendaItems.length > 20) {
      numColunas = 5;
    } else if (legendaItems.length > 15) {
      numColunas = 4;
    } else if (legendaItems.length > 10) {
      numColunas = 3;
    } else {
      numColunas = 2;
    }

    const larguraColuna = larguraTotal / numColunas;
    const alturaPorItem = 12;
    const itemsPorColuna = Math.ceil(legendaItems.length / numColunas);

    const alturaTotal = itemsPorColuna * alturaPorItem;

    if (yInicial + alturaTotal > doc.page.height - 40) {
      doc.addPage();
      yInicial = this.config.margemSuperior;
    }

    legendaItems.forEach((item, index) => {
      const coluna = Math.floor(index / itemsPorColuna);
      const linha = index % itemsPorColuna;

      const xPos = this.config.margemEsquerda + coluna * larguraColuna;
      const yPos = yInicial + linha * alturaPorItem;

      doc.fillColor(item.color);
      doc.rect(xPos, yPos, 6, 6).fill();
      doc.fillColor('#000000');

      const texto = `- ${item.percentual} ${item.label}`;

      const larguraTextoDisponivel = larguraColuna - 10;
      let textoExibido = texto;

      const larguraTexto = doc.widthOfString(texto);
      if (larguraTexto > larguraTextoDisponivel) {
        if (texto.length > 35) {
          const partes = texto.split(' ');
          if (partes.length > 2) {
            textoExibido = `- ${item.percentual} ${item.label.substring(0, 25)}...`;
          } else {
            textoExibido = texto.substring(0, 32) + '...';
          }
        }
      }

      doc.text(textoExibido, xPos + 8, yPos - 1, {
        width: larguraTextoDisponivel,
        align: 'left',
      });
    });

    doc.y = yInicial + alturaTotal + 10;
  }

  private adicionarLegendaCompactaFinal(
    doc: PDFKit.PDFDocument,
    legendaItems: { color: string; label: string; percentual: string }[]
  ): void {
    const yInicial = doc.y;

    doc.fontSize(8);
    doc.font('Helvetica');

    const larguraTotal = this.config.larguraUtil;

    let numColunas;
    if (legendaItems.length > 20) {
      numColunas = 5;
    } else if (legendaItems.length > 15) {
      numColunas = 4;
    } else if (legendaItems.length > 10) {
      numColunas = 3;
    } else if (legendaItems.length > 5) {
      numColunas = 2;
    } else {
      numColunas = 1;
    }

    const larguraColuna = larguraTotal / numColunas;
    const alturaPorItem = 8;
    const itemsPorColuna = Math.ceil(legendaItems.length / numColunas);

    const alturaTotal = itemsPorColuna * alturaPorItem;

    if (yInicial + alturaTotal > doc.page.height - 40) {
      this.adicionarLegendaSuperCompacta(doc, legendaItems, yInicial);
      return;
    }

    legendaItems.forEach((item, index) => {
      const coluna = Math.floor(index / itemsPorColuna);
      const linha = index % itemsPorColuna;

      const xPos = this.config.margemEsquerda + coluna * larguraColuna;
      const yPos = yInicial + linha * alturaPorItem;

      doc.fillColor(item.color);
      doc.rect(xPos, yPos, 4, 4).fill();
      doc.fillColor('#000000');

      const texto = ` ${item.percentual} ${item.label}`;

      const larguraTextoDisponivel = larguraColuna - 6;
      let textoExibido = texto;

      const larguraTexto = doc.widthOfString(texto);
      if (larguraTexto > larguraTextoDisponivel) {
        const maxChars = Math.floor(larguraTextoDisponivel / 4);
        if (item.label.length > maxChars - 5) {
          textoExibido = ` ${item.percentual} ${item.label.substring(0, maxChars - 8)}...`;
        }
      }

      doc.text(textoExibido, xPos + 6, yPos - 1, {
        width: larguraTextoDisponivel,
        align: 'left',
      });
    });

    doc.y = yInicial + alturaTotal + 5;
  }

  private adicionarLegendaSuperCompacta(
    doc: PDFKit.PDFDocument,
    legendaItems: { color: string; label: string; percentual: string }[],
    yInicial: number
  ): void {
    doc.fontSize(7);
    doc.font('Helvetica');

    const numColunas = 6;
    const larguraColuna = this.config.larguraUtil / numColunas;
    const alturaPorItem = 7;
    const itemsPorColuna = Math.ceil(legendaItems.length / numColunas);

    legendaItems.forEach((item, index) => {
      const coluna = Math.floor(index / itemsPorColuna);
      const linha = index % itemsPorColuna;

      const xPos = this.config.margemEsquerda + coluna * larguraColuna;
      const yPos = yInicial + linha * alturaPorItem;

      doc.fillColor(item.color);
      doc.rect(xPos, yPos, 3, 3).fill();
      doc.fillColor('#000000');

      const textoCompacto = ` ${item.percentual} ${item.label.substring(0, 1)}...`;

      doc.text(textoCompacto, xPos + 5, yPos - 1, {
        width: larguraColuna - 5,
        align: 'left',
      });
    });

    doc.y = yInicial + itemsPorColuna * alturaPorItem + 10;
  }

  private adicionarListaTextoFallback(
    doc: PDFKit.PDFDocument,
    opcoes: OpcaoPerguntaFechada[]
  ): void {
    doc.fontSize(9);
    doc.font('Helvetica');

    const alturaEstimada = opcoes.length * 12 + 20;
    if (doc.y + alturaEstimada > doc.page.height - 50) {
      doc.addPage();
      doc.y = this.config.margemSuperior;
    }

    opcoes.forEach((opcao: OpcaoPerguntaFechada, index) => {
      const [label, percentual] = Object.entries(opcao)[0];
      const valorFormatado = percentual.toString().includes('%')
        ? percentual.toString()
        : `${percentual}%`;

      const texto = `• ${valorFormatado} ${label}`;

      if (texto.length > 80) {
        const partes = this.quebrarTextoLongo(texto, 80);
        partes.forEach((parte, parteIndex) => {
          const prefixo = parteIndex === 0 ? '• ' : '  ';
          doc.text(prefixo + parte, this.config.margemEsquerda, doc.y, {
            width: this.config.larguraUtil - 10,
            align: 'left',
          });
          doc.moveDown(0.1);
        });
      } else {
        doc.text(texto, this.config.margemEsquerda, doc.y, {
          width: this.config.larguraUtil - 10,
          align: 'left',
        });
        doc.moveDown(0.1);
      }
    });

    doc.moveDown(0.3);
  }

  private quebrarTextoLongo(texto: string, maxLength: number): string[] {
    const partes: string[] = [];
    const palavras = texto.split(' ');
    let linhaAtual = '';

    palavras.forEach((palavra) => {
      if ((linhaAtual + palavra).length <= maxLength) {
        linhaAtual += (linhaAtual ? ' ' : '') + palavra;
      } else {
        if (linhaAtual) partes.push(linhaAtual);
        linhaAtual = palavra;
      }
    });

    if (linhaAtual) partes.push(linhaAtual);
    return partes;
  }

  private async adicionarPerguntasAbertas(
    doc: PDFKit.PDFDocument,
    dados: DadosQuestionario,
    perguntasAbertas: PerguntaAbertaComResumo[]
  ): Promise<void> {
    let perguntaIndex = dados.porcentagemPorPerguntaFechada.length + 1;

    for (const { pergunta, resumo, respostas } of perguntasAbertas) {
      if (doc.y > 400) {
        doc.addPage();
        doc.y = this.config.margemSuperior;
      }

      doc.addNamedDestination(`pergunta_${perguntaIndex}`);

      doc.fontSize(16);
      doc.font('Helvetica-Bold');

      if (doc.y > doc.page.height - 100) {
        doc.addPage();
        doc.y = this.config.margemSuperior;
      }

      doc.text(
        `${perguntaIndex}. ${pergunta}`,
        this.config.margemEsquerda,
        doc.y,
        {
          width: this.config.larguraUtil,
          align: 'left',
        }
      );

      doc.y += 10;

      await this.adicionarSecaoSuperCompacta(doc, resumo, respostas);

      perguntaIndex++;

      if (doc.y < doc.page.height - 100) {
        doc.y += 15;
      }
    }
  }

  private async adicionarSecaoSuperCompacta(
    doc: PDFKit.PDFDocument,
    resumo: string,
    respostas: string[]
  ): Promise<void> {
    const yInicial = doc.y;

    doc.fillColor('#05226F');
    doc
      .roundedRect(
        this.config.margemEsquerda - 3,
        yInicial,
        this.config.larguraUtil + 6,
        14,
        2
      )
      .fill();

    doc.fillColor('#ffffff');
    doc.fontSize(9);
    doc.font('Helvetica-Bold');
    doc.text('ANÁLISE DAS RESPOSTAS', this.config.margemEsquerda, yInicial + 3);

    doc.y = yInicial + 16;
    doc.fillColor('#000000');

    const resumoValido =
      resumo &&
      resumo.trim().length > 0 &&
      !resumo.includes('Total de') &&
      !resumo.includes('opiniões variam');

    if (resumoValido) {
      this.adicionarResumoSuperCompacto(doc, resumo);
    }

    this.adicionarRespostasSuperCompactas(doc, respostas.slice(0, 15));
  }

  private adicionarResumoSuperCompacto(
    doc: PDFKit.PDFDocument,
    resumo: string
  ): void {
    doc.fillColor('#2c3e50');
    doc.fontSize(8);
    doc.font('Helvetica-Bold');
    doc.text('Resumo:', this.config.margemEsquerda, doc.y);
    doc.y += 3;

    doc.fillColor('#000000');
    doc.fontSize(8);
    doc.font('Helvetica');

    const options = {
      width: this.config.larguraUtil,
      align: 'justify' as const,
      lineGap: 1,
      paragraphGap: 0,
    };

    const yBefore = doc.y;

    try {
      doc.text(resumo, this.config.margemEsquerda, doc.y, options);
      doc.y += 2;
    } catch (error) {
      this.logger.warn('Resumo muito longo, usando abordagem simplificada');
      doc.y = yBefore;

      const partes = this.dividirResumoEmPartes(resumo, 1500);

      for (let i = 0; i < partes.length; i++) {
        if (i > 0 && doc.y > 600) {
          doc.addPage();
          doc.y = this.config.margemSuperior;
        }

        doc.text(partes[i], this.config.margemEsquerda, doc.y, options);
        doc.y += 2;
      }
    }
  }

  private adicionarRespostasSuperCompactas(
    doc: PDFKit.PDFDocument,
    respostas: string[]
  ): void {
    doc.fillColor('#2c3e50');
    doc.fontSize(8);
    doc.font('Helvetica-Bold');
    doc.text('Algumas respostas:', this.config.margemEsquerda, doc.y);
    doc.y += 3;

    doc.fillColor('#000000');
    doc.fontSize(8);
    doc.font('Helvetica');

    const optionsResposta = {
      width: this.config.larguraUtil,
      align: 'left' as const,
      lineGap: 0.5,
    };

    respostas.forEach((resposta, index) => {
      if (doc.y > 700) {
        doc.addPage();
        doc.y = this.config.margemSuperior;
      }

      const respostaTratada = resposta?.trim() || '[Resposta em branco]';
      const textoResposta = `${index + 1}. ${respostaTratada}`;

      if (index % 2 === 0) {
        doc.fillColor('#f8f9fa');
        doc
          .rect(
            this.config.margemEsquerda - 3,
            doc.y,
            this.config.larguraUtil + 6,
            10
          )
          .fill();
        doc.fillColor('#000000');
      }

      doc.text(
        textoResposta,
        this.config.margemEsquerda,
        doc.y + 1,
        optionsResposta
      );

      const linhasEstimadas = Math.ceil(textoResposta.length / 100);
      doc.y += Math.max(linhasEstimadas * 8, 10);
    });
  }

  private dividirResumoEmPartes(resumo: string, maxLength: number): string[] {
    const partes: string[] = [];
    let inicio = 0;

    while (inicio < resumo.length) {
      let fim = Math.min(inicio + maxLength, resumo.length);

      if (fim < resumo.length) {
        const ultimoPonto = resumo.lastIndexOf('.', fim);
        const ultimoParagrafo = resumo.lastIndexOf('\n', fim);

        if (ultimoPonto > inicio && ultimoPonto > fim - 200) {
          fim = ultimoPonto + 1;
        } else if (ultimoParagrafo > inicio && ultimoParagrafo > fim - 100) {
          fim = ultimoParagrafo + 1;
        }
      }

      partes.push(resumo.substring(inicio, fim).trim());
      inicio = fim;
    }

    return partes;
  }
}
