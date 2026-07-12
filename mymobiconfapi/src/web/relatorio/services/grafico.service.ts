import { Injectable, Logger } from '@nestjs/common';

interface OpcaoPerguntaFechada {
  [key: string]: string;
}

interface GraficoResult {
  graficoBuffer: Buffer;
  legendaItems: { color: string; label: string; percentual: string }[];
}

@Injectable()
export class GraficoService {
  private readonly logger = new Logger(GraficoService.name);
  private readonly cores = [
    '#3498DB',
    '#2ECC71',
    '#E74C3C',
    '#F39C12',
    '#9B59B6',
    '#1ABC9C',
    '#34495E',
    '#E67E22',
    '#2980B9',
    '#8E44AD',
    '#16A085',
    '#C0392B',
    '#27AE60',
    '#D35400',
    '#7D3C98',
    '#2C3E50',
    '#F1C40F',
    '#E74C3C',
  ];

  async gerarGraficoPizza(
    opcoes: OpcaoPerguntaFechada[]
  ): Promise<GraficoResult> {
    try {
      const opcoesProcessadas = this.processarOpcoes(opcoes);

      if (
        opcoesProcessadas.length === 0 ||
        opcoesProcessadas.every((op) => op.valor === 0)
      ) {
        return this.criarGraficoVazio();
      }

      return await this.criarGraficoPizzaNormal(opcoesProcessadas);
    } catch (error) {
      this.logger.error(`Erro ao gerar gráfico: ${error.message}`);
      return this.criarRepresentacaoTextual(this.processarOpcoes(opcoes));
    }
  }

  private async criarGraficoPizzaNormal(
    opcoesOrdenadas: any[]
  ): Promise<GraficoResult> {
    try {
      const { createCanvas } = await import('@napi-rs/canvas');

      // ✅ USAR TAMANHO DINÂMICO BASEADO NO NÚMERO DE OPÇÕES
      let largura = 420;
      let altura = 240;

      if (opcoesOrdenadas.length > 12) {
        largura = 480;
        altura = 320;
      } else if (opcoesOrdenadas.length > 8) {
        largura = 450;
        altura = 280;
      }

      const canvas = createCanvas(largura, altura);
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, largura, altura);

      const opcoesComValor = opcoesOrdenadas.filter((op) => op.valor > 0);

      if (opcoesComValor.length === 0) {
        return this.criarGraficoVazio();
      }

      const centroX = largura / 2;
      const centroY = altura / 2;
      const raio = 75;
      let anguloInicio = 0;

      const total = opcoesComValor.reduce((sum, op) => sum + op.valor, 0);

      opcoesComValor.forEach((op, index) => {
        const cor = this.cores[index % this.cores.length];
        const angulo = (op.valor / total) * 2 * Math.PI;

        ctx.fillStyle = cor;
        ctx.beginPath();
        ctx.moveTo(centroX, centroY);
        ctx.arc(centroX, centroY, raio, anguloInicio, anguloInicio + angulo);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        anguloInicio += angulo;
      });

      const legendaItems = opcoesOrdenadas.map((op, index) => ({
        color: this.cores[index % this.cores.length],
        label: op.label,
        percentual: op.percentual,
      }));

      return {
        graficoBuffer: canvas.toBuffer('image/png'),
        legendaItems,
      };
    } catch (error) {
      this.logger.warn('Erro no canvas, usando fallback textual');
      return this.criarRepresentacaoTextual(opcoesOrdenadas);
    }
  }

  private processarOpcoes(opcoes: OpcaoPerguntaFechada[]): any[] {
    if (!opcoes || !Array.isArray(opcoes)) {
      return [];
    }

    return opcoes
      .map((opcao, index) => {
        try {
          let label, percentual;

          if (typeof opcao === 'object' && opcao !== null) {
            const entries = Object.entries(opcao);
            if (entries.length > 0) {
              [label, percentual] = entries[0];
            } else {
              label = `Opção ${index + 1}`;
              percentual = '0%';
            }
          } else {
            label = `Opção ${index + 1}`;
            percentual = '0%';
          }

          const valorNumerico =
            parseFloat(
              percentual.toString().replace('%', '').replace(',', '.')
            ) || 0;

          const percentualFormatado = percentual.toString().includes('%')
            ? percentual.toString()
            : `${percentual}%`;

          return {
            label: label.toString(),
            percentual: percentualFormatado,
            valor: valorNumerico,
          };
        } catch (error) {
          this.logger.warn(
            `Erro ao processar opção ${index}: ${error.message}`
          );
          return {
            label: `Opção ${index + 1}`,
            percentual: '0%',
            valor: 0,
          };
        }
      })
      .sort((a, b) => b.valor - a.valor);
  }

  private criarGraficoVazio(): GraficoResult {
    try {
      const { createCanvas } = require('@napi-rs/canvas');

      const largura = 420;
      const altura = 240;
      const canvas = createCanvas(largura, altura);
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, largura, altura);

      ctx.fillStyle = '#666666';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(
        'Sem dados suficientes para gerar gráfico',
        largura / 2,
        altura / 2
      );

      return {
        graficoBuffer: canvas.toBuffer('image/png'),
        legendaItems: [],
      };
    } catch (error) {
      return {
        graficoBuffer: Buffer.from([]),
        legendaItems: [],
      };
    }
  }

  private criarRepresentacaoTextual(opcoesOrdenadas: any[]): GraficoResult {
    const legendaItems = opcoesOrdenadas.map((op, index) => ({
      color: this.cores[index % this.cores.length],
      label: op.label,
      percentual: op.percentual.includes('%')
        ? op.percentual
        : `${op.percentual}%`,
    }));

    return {
      graficoBuffer: Buffer.from([]),
      legendaItems,
    };
  }
}
