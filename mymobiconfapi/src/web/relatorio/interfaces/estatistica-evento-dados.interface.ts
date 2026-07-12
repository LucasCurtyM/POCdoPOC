// interfaces/estatistica-evento-dados.interface.ts
export interface DadosAtividade {
  atividade: {
    id: string;
    nome: string;
    dataInicio: Date;
    dataFim: Date;
  };
  reacoesPorCategoria: Record<string, number>;
  atividadeComentarios: Array<{
    id: string;
    mensagem: string;
    createdAt: Date;
  }>;
  totalCheckins?: number;
  totalParticipacoes?: number;
  totalPerguntas?: number;
  totalPerguntasLidas?: number;
}

export interface DadoGamificacao {
  id: string;
  ativo: boolean;
  numeroMissoes: number;
  premio: string;
  tags: string[];
  totalMissoesConcluidas: number;
  totalMissoesAtribuidas: number;
}

export interface ParticipantesEstatistica {
  total: { total: number };
  participanteGamificacao: number;
}

export interface QuestionariosEstatistica {
  respostasTotais: number;
}

export interface ComentariosEstatistica {
  total: number;
}

export interface PatrocinadoresEstatistica {
  total: number;
}

export interface AtividadesEstatistica {
  total: number;
  dadosAtividades: DadosAtividade[];
}

export interface NoticiasEstatistica {
  total: number;
}

export interface GamificacoesEstatistica {
  total: number;
  dadoGamificacao: DadoGamificacao[];
}

export interface EstatisticasEventoDados {
  eventoId: string;
  nomeEvento?: string;
  participantes: ParticipantesEstatistica;
  questionarios: QuestionariosEstatistica;
  comentarios: ComentariosEstatistica;
  patrocinadores: PatrocinadoresEstatistica;
  atividades: AtividadesEstatistica;
  noticias: NoticiasEstatistica;
  gamificacoes: GamificacoesEstatistica;
  // Novos campos para estatísticas gerais
  totalCheckins?: number;
  totalAtividadesAgenda?: number;
  totalPerguntas?: number;
  totalPerguntasLidas?: number;
  totalMissoes?: number;
  totalMissoesCumpridas?: number;
}
