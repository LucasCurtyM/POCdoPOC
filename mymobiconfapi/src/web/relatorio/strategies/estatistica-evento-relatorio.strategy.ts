// estatistica-evento-relatorio.strategy.ts
import { Injectable } from '@nestjs/common';
import {
  EstatisticasEventoDados,
  DadosAtividade,
} from '../interfaces/estatistica-evento-dados.interface';
import * as PDFKit from 'pdfkit';
import * as fs from 'fs';
import * as path from 'path';
import { BaseRelatorioStrategy } from './base-strategy.strategy';

@Injectable()
export class EstatisticaEventoRelatorioStrategy extends BaseRelatorioStrategy {
  // Cores do tema
  private readonly cores = {
    primary: '#05226f',
    primaryLight: '#e8edff',
    primaryForeground: '#ffffff',
    neutral: '#6b7280',
  };

  async gerarRelatorio(dados: EstatisticasEventoDados): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFKit({
          margin: this.config.margemSuperior,
          size: 'A4',
          info: {
            Title: `Relatório de Estatísticas do Evento`,
            Author: 'Sistema de Eventos',
            Subject: 'Relatório de Estatísticas',
            Keywords: 'estatísticas, evento, relatório',
          },
          bufferPages: true,
        });

        const chunks: Buffer[] = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        // Preparar dados para o sumário dinâmico
        const atividadesOrdenadas = dados.atividades.dadosAtividades
          ? [...dados.atividades.dadosAtividades].sort((a, b) => {
              return (
                new Date(a.atividade.dataInicio).getTime() -
                new Date(b.atividade.dataInicio).getTime()
              );
            })
          : [];

        const atividadesPorDia =
          this.agruparAtividadesPorDia(atividadesOrdenadas);
        const datas = Object.keys(atividadesPorDia);

        this.adicionarCabecalho(doc, dados);
        this.adicionarSumario(doc, datas);
        this.adicionarResumoEstatisticasComTema(doc, dados);

        // Forçar nova página para atividades
        doc.addPage();
        this.adicionarDetalhesAtividadesComTema(
          doc,
          dados,
          atividadesPorDia,
          datas
        );

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  private adicionarCabecalho(
    doc: PDFKit.PDFDocument,
    dados: EstatisticasEventoDados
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
      // Continuar sem logo
    }

    const titulo = dados.nomeEvento
      ? `Relatório de Estatísticas - ${dados.nomeEvento}`
      : 'Relatório de Estatísticas do Evento';

    doc.fontSize(20);
    doc.font('Helvetica-Bold');
    doc.fillColor('#000000'); // Título principal em preto
    doc.text(titulo, this.config.margemEsquerda, 40, {
      align: 'left',
      width: this.config.larguraUtil - 60,
    });

    doc.moveDown(0.5);
    this.adicionarLinhaSeparadora(doc);
  }

  private adicionarSumario(doc: PDFKit.PDFDocument, datas: string[]): void {
    doc.fontSize(16);
    doc.font('Helvetica-Bold');
    doc.fillColor('#000000'); // Título do sumário em preto
    doc.text('Sumário', this.config.margemEsquerda, doc.y);
    doc.moveDown(0.3);

    // Itens do sumário
    const itensSumario = [
      { texto: 'Resumo das Estatísticas', destino: 'resumo_estatisticas' },
      { texto: 'Atividades', destino: 'atividades' },
    ];

    // Adicionar datas como subtópicos
    datas.forEach((data) => {
      itensSumario.push({
        texto: data,
        destino: `data_${data.replace('/', '_')}`,
      });
    });

    doc.fontSize(11);
    doc.font('Helvetica');

    itensSumario.forEach((item, index) => {
      const yPos = doc.y;
      const isSubtopico = index >= 2;
      const margemEsquerda = isSubtopico
        ? this.config.margemEsquerda + 20
        : this.config.margemEsquerda;

      doc.fillColor('#000000'); // Itens do sumário em preto
      doc.text(item.texto, margemEsquerda, yPos, {
        underline: true,
      });

      (doc as any).goTo(
        margemEsquerda,
        yPos,
        this.config.larguraUtil - (isSubtopico ? 20 : 0),
        12,
        item.destino
      );

      doc.moveDown(0.2);
    });

    doc.moveDown(0.3);
    this.adicionarLinhaSeparadora(doc);
  }

  private adicionarResumoEstatisticasComTema(
    doc: PDFKit.PDFDocument,
    dados: EstatisticasEventoDados
  ): void {
    doc.addNamedDestination('resumo_estatisticas');

    doc.fontSize(16);
    doc.font('Helvetica-Bold');
    doc.fillColor('#000000'); // Título em preto
    doc.text('Resumo das Estatísticas', this.config.margemEsquerda, doc.y);
    doc.moveDown(0.3);

    // Texto explicativo - posicionado após o título do resumo
    doc.fontSize(10);
    doc.font('Helvetica-Oblique');
    doc.fillColor(this.cores.neutral); // Mantém a cor original do texto explicativo
    doc.text(
      'Este relatório apresenta estatísticas completas do evento, incluindo participação, engajamento e detalhes de todas as atividades realizadas.',
      this.config.margemEsquerda,
      doc.y,
      {
        width: this.config.larguraUtil,
        align: 'left',
      }
    );
    doc.moveDown(0.5);

    const totalParticipantes = dados.participantes.total?.total || 0;

    const categorias = [
      {
        titulo: 'Cadastro e Estrutura',
        corFundo: this.cores.primaryLight,
        corBorda: this.cores.primary,
        estatisticas: [
          { label: 'Participantes', valor: totalParticipantes.toString() },
          {
            label: 'Atividades',
            valor: dados.atividades.total?.toString() || '0',
          },
          {
            label: 'Patrocinadores',
            valor: dados.patrocinadores.total?.toString() || '0',
          },
          {
            label: 'Notícias Publicadas',
            valor: dados.noticias.total?.toString() || '0',
          },
        ],
      },
      {
        titulo: 'Utilização e Engajamento',
        corFundo: '#f0e8ff',
        corBorda: '#7c0aba',
        estatisticas: [
          {
            label: 'Check-ins Realizados',
            valor: dados.totalCheckins?.toString() || '0',
          },
          {
            label: 'Adições a Agenda',
            valor: dados.totalAtividadesAgenda?.toString() || '0',
          },
          {
            label: 'Respostas em Questionários',
            valor: dados.questionarios.respostasTotais?.toString() || '0',
          },
          {
            label: 'Comentários no Evento',
            valor: dados.comentarios.total?.toString() || '0',
          },
          {
            label: 'Perguntas Realizadas',
            valor: dados.totalPerguntas?.toString() || '0',
          },
        ],
      },
      {
        titulo: 'Gamificação',
        corFundo: '#e8fcf7',
        corBorda: '#18bc9c',
        estatisticas: [
          {
            label: 'Participantes na Gamificação',
            valor:
              dados.participantes.participanteGamificacao?.toString() || '0',
          },
          {
            label: 'Missões Concluídas',
            valor: `${dados.totalMissoesCumpridas || 0}/${dados.totalMissoes || 0}`,
          },
        ],
      },
    ];

    let yPosAtual = doc.y;

    categorias.forEach((categoria) => {
      if (yPosAtual > 600) {
        const espacoNecessario = 120;
        if (yPosAtual + espacoNecessario > 750) {
          doc.addPage();
          yPosAtual = this.config.margemSuperior;
        }
      }

      const linhas = Math.ceil(categoria.estatisticas.length / 2);
      const categoriaAltura = 35 + linhas * 30;

      // Container
      doc
        .fillColor(categoria.corFundo)
        .roundedRect(
          this.config.margemEsquerda,
          yPosAtual,
          this.config.larguraUtil,
          categoriaAltura,
          6
        )
        .fill();

      doc
        .strokeColor(categoria.corBorda)
        .lineWidth(1)
        .roundedRect(
          this.config.margemEsquerda,
          yPosAtual,
          this.config.larguraUtil,
          categoriaAltura,
          6
        )
        .stroke();

      // Título da categoria em preto
      doc
        .fillColor('#000000')
        .fontSize(11)
        .font('Helvetica-Bold')
        .text(
          categoria.titulo,
          this.config.margemEsquerda + 12,
          yPosAtual + 12
        );

      let yPosEstatisticas = yPosAtual + 25;

      // Estatísticas - mantém cores originais
      categoria.estatisticas.forEach((estatistica, index) => {
        const coluna = index % 2;
        const linha = Math.floor(index / 2);
        const xPos =
          this.config.margemEsquerda +
          12 +
          coluna * (this.config.larguraUtil / 2);
        const yPos = yPosEstatisticas + linha * 28;

        // Label - mantém cor original (não especificada, mas mantemos o comportamento atual)
        doc
          .fontSize(9)
          .font('Helvetica')
          .fillColor('#000000') // Labels em preto para melhor contraste
          .text(estatistica.label, xPos, yPos, {
            width: this.config.larguraUtil / 2 - 20,
          });

        // Valor - mantém cor original do design
        doc
          .fontSize(12)
          .font('Helvetica-Bold')
          .fillColor('#000000') // Valores em preto para melhor contraste
          .text(estatistica.valor, xPos, yPos + 12, {
            width: this.config.larguraUtil / 2 - 20,
          });
      });

      yPosAtual += categoriaAltura + 12;
    });

    doc.y = yPosAtual;
    this.adicionarLinhaSeparadora(doc);
  }

  private adicionarDetalhesAtividadesComTema(
    doc: PDFKit.PDFDocument,
    dados: EstatisticasEventoDados,
    atividadesPorDia: { [data: string]: DadosAtividade[] },
    datas: string[]
  ): void {
    doc.addNamedDestination('atividades');

    doc
      .fontSize(16)
      .font('Helvetica-Bold')
      .fillColor('#000000') // Título "Atividades" em preto
      .text('Atividades', this.config.margemEsquerda, doc.y);

    doc.moveDown(0.3);

    if (
      !dados.atividades.dadosAtividades ||
      dados.atividades.dadosAtividades.length === 0
    ) {
      doc
        .fontSize(11)
        .font('Helvetica')
        .fillColor('#000000')
        .text(
          'Nenhuma atividade com dados disponíveis.',
          this.config.margemEsquerda,
          doc.y
        );

      doc.moveDown(0.3);
      this.adicionarLinhaSeparadora(doc);
      return;
    }

    // Exibir atividades agrupadas por dia
    for (const [data, atividades] of Object.entries(atividadesPorDia)) {
      if (doc.y > doc.page.height - 150) {
        doc.addPage();
      }

      doc.addNamedDestination(`data_${data.replace('/', '_')}`);

      // Marcador do dia - mantém cores originais
      const marcadorAltura = 22;
      doc
        .fillColor(this.cores.primary)
        .rect(
          this.config.margemEsquerda,
          doc.y,
          this.config.larguraUtil,
          marcadorAltura
        )
        .fill();

      doc
        .fillColor(this.cores.primaryForeground)
        .fontSize(11)
        .font('Helvetica-Bold')
        .text(data, this.config.margemEsquerda + 12, doc.y + 6);

      doc.y += marcadorAltura + 8;

      // Atividades do dia
      atividades.forEach((atividadeDados, index) => {
        if (doc.y > doc.page.height - 80) {
          doc.addPage();
        }

        const atividade = atividadeDados.atividade;
        const checkins = atividadeDados.totalCheckins || 0;
        const naAgenda = atividadeDados.totalParticipacoes || 0;
        const perguntas = atividadeDados.totalPerguntas || 0;

        // Formatar horários
        const dataInicio = new Date(atividade.dataInicio);
        const dataFim = new Date(atividade.dataFim);

        const horaInicio = dataInicio.toLocaleTimeString('pt-BR', {
          timeZone: 'America/Sao_Paulo',
          hour: '2-digit',
          minute: '2-digit',
        });

        const horaFim = dataFim.toLocaleTimeString('pt-BR', {
          timeZone: 'America/Sao_Paulo',
          hour: '2-digit',
          minute: '2-digit',
        });

        // Nome e horário - AGORA EM PRETO
        const linhaAtividade = `${atividade.nome} (${horaInicio} - ${horaFim})`;

        doc
          .fontSize(10)
          .font('Helvetica-Bold')
          .fillColor('#000000') // Nome da atividade + horário em preto
          .text(linhaAtividade, this.config.margemEsquerda, doc.y);

        doc.y += 6;

        // Métricas - MANTÉM CORES ORIGINAIS (cinza)
        doc.fontSize(9).font('Helvetica').fillColor(this.cores.neutral); // Mantém a cor neutra original para os valores

        doc.text(
          `Adições a agenda: ${naAgenda}`,
          this.config.margemEsquerda,
          doc.y
        );
        doc.y += 6;

        doc.text(
          `Perguntas feitas: ${perguntas}`,
          this.config.margemEsquerda,
          doc.y
        );
        doc.y += 6;

        doc.text(`Check-ins: ${checkins}`, this.config.margemEsquerda, doc.y);
        doc.y += 10;

        // Linha separadora
        if (index < atividades.length - 1) {
          doc
            .moveTo(this.config.margemEsquerda, doc.y)
            .lineTo(this.config.margemEsquerda + this.config.larguraUtil, doc.y)
            .strokeColor('#e5e7eb')
            .lineWidth(0.5)
            .stroke();

          doc.y += 6;
        }
      });

      // Espaço entre dias
      if (Object.keys(atividadesPorDia).length > 1) {
        doc.y += 4;
      }
    }

    this.adicionarLinhaSeparadora(doc);
  }

  private agruparAtividadesPorDia(atividades: DadosAtividade[]): {
    [data: string]: DadosAtividade[];
  } {
    const grupos: { [data: string]: DadosAtividade[] } = {};

    atividades.forEach((atividadeDados) => {
      if (!atividadeDados.atividade.dataInicio) return;

      const dataInicio = new Date(atividadeDados.atividade.dataInicio);
      const dataFormatada = dataInicio.toLocaleDateString('pt-BR', {
        timeZone: 'America/Sao_Paulo',
        day: '2-digit',
        month: '2-digit',
      });

      if (!grupos[dataFormatada]) {
        grupos[dataFormatada] = [];
      }
      grupos[dataFormatada].push(atividadeDados);
    });

    return grupos;
  }

  protected adicionarLinhaSeparadora(doc: PDFKit.PDFDocument): void {
    const y = doc.y + 3;
    doc
      .moveTo(this.config.margemEsquerda, y)
      .lineTo(this.config.margemEsquerda + this.config.larguraUtil, y)
      .strokeColor('#e5e7eb')
      .lineWidth(1)
      .stroke();

    doc.y += 8;
  }
}
