export interface RelatorioConfig {
  margemEsquerda: number;
  larguraUtil: number;
  margemSuperior: number;
  margemInferior: number;
}

export interface PaginacaoConfig {
  alturaMinimaParaNovaPagina: number;
  espacamentoEntreSecoes: number;
}

export interface RelatorioMetadata {
  titulo: string;
  autor: string;
  assunto: string;
  palavrasChave: string[];
}
