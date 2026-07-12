export interface IRelatorioStrategy {
  gerarRelatorio(dados: any): Promise<Buffer>;
}
