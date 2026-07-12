export interface ComentarioItem {
  timestamp: string;
  mensagem: string;
}

export interface ComentariosPorDia {
  dia: string;
  comentarios: ComentarioItem[];
  totalComentariosDia: number;
}

export interface ComentariosEventoDados {
  nomeEvento: string;
  totalComentarios: number;
  totalParticipantes: number;
  comentariosPorDia: ComentariosPorDia[];
}
