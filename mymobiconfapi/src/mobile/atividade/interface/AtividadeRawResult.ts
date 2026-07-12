export interface AtividadeRawResult {
  id: string;
  nome: string;
  descricao: string;
  sigla: string;
  dataInicio: Date;
  dataFim: Date;
  nomeLugar: string;
  inscrito: boolean;
  presencaConfirmada: boolean;
  checkin: boolean | null;
  perguntar: boolean | null;
  tagIds?: string[];
}
