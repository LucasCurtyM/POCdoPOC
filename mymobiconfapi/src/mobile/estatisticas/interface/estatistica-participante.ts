export interface NomeParticipante {
  nome: string;
}

export interface QuantidadeDuvidas {
  total: number;
  lidas: number;
}
export interface QuantidadeComentarios {
  total: number;
}
export interface TotalAtividadesInscritas {
  totalAtividadesInscritas: number;
}

export interface EstatisticasCheckInsDetalhadas {
  totalCheckIns: number;
}
export interface PerfilPreenchido {
  perfilPreenchido: boolean;
}
export interface TotalQuestionariosRespondidos {
  totalQuestionariosRespondidos: number;
}
export interface EstatisticaParticipanteReturn {
  nomeParticipante: string;
  totalComentarios: number;
  duvidas: {
    total: number;
    lidas: number;
  };
  totalAtividadesInscritas: number;
  totalCheckIns: number;
  perfilPreenchido: boolean;
  totalQuestionariosRespondidos: number;
  totalEstandesVisitados: number;
}
