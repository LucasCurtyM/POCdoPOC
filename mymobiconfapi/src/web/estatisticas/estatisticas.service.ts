import { Questionario } from 'src/core/entities/questionario/questionario.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BadRequestException, Injectable } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { EventoComentarios } from 'src/core/entities/evento/evento-comentarios.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { AtividadeComentarios } from 'src/core/entities/atividade/atividade-comentarios.entity';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { EstatisticasEventoReturn } from 'src/web/estatisticas/interface/estatisticas-evento.interface';
import { DataSource } from 'typeorm';
import {
  ComentarioItem,
  ComentariosEventoDados,
  ComentariosPorDia,
} from '../relatorio/interfaces/comentarios-evento-dados.interface';
import { I18nContext, I18nService } from 'nestjs-i18n';

@Injectable()
export class EstatisticaService {
  constructor(
    @InjectRepository(Atividade)
    private readonly atividadeRepository: Repository<Atividade>,
    @InjectRepository(AtividadeComentarios)
    private readonly atividadeComentariosRepository: Repository<AtividadeComentarios>,
    @InjectRepository(Questionario)
    private readonly questionarioRepository: Repository<Questionario>,
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    private readonly dataSource: DataSource,
    private readonly i18n: I18nService
  ) {}

  async obtemDadosGeraisQuestionarios(
    id: string,
    clienteId: string
  ): Promise<{
    respostasTotais: number;
    contagemIndividualQuestionarios: Array<Record<string, number>>;
  }> {
    const evento = await this.eventoRepository.findOne({
      where: { id, deletedAt: null },
    });

    if (!evento) {
      throw new BadRequestException(
        this.i18n.t('web.ESTATISTICAS.EVENTO_NAO_ENCONTRADO', {
          lang: I18nContext.current().lang,
        })
      );
    }

    if (evento.clienteId != clienteId) {
      throw new BadRequestException(
        this.i18n.t('web.ESTATISTICAS.ACESSO_NEGADO_CLIENTE', {
          lang: I18nContext.current().lang,
        })
      );
    }

    const resultado = await this.questionarioRepository.manager.query(
      `
    SELECT 
      q.id as questionario_id,
      q.nome as questionario_nome,
      COUNT(DISTINCT rp."participanteId") as numero_respostas
    FROM questionario q
    LEFT JOIN questionario_perguntas qp ON qp."questionarioId" = q.id
    LEFT JOIN questionario_resposta_participante rp ON rp."perguntaId" = qp.id
    WHERE q."eventoId" = $1 
      AND q."deletedAt" IS NULL
    GROUP BY q.id, q.nome
    ORDER BY q.nome
  `,
      [id]
    );

    const respostasTotais = resultado.reduce(
      (acc, item) => acc + parseInt(item.numero_respostas || '0', 10),
      0
    );

    const contagemIndividualQuestionarios = resultado.map((item) => ({
      [item.questionario_nome]: parseInt(item.numero_respostas || '0', 10),
    }));

    return {
      respostasTotais,
      contagemIndividualQuestionarios,
    };
  }

  async obtemDadosIndividuaisQuestionario(
    id: string,
    clienteId: string
  ): Promise<{
    nome: string;
    numeroDeRespostas: number;
    porcentagemPorPerguntaFechada: Array<
      Record<string, Array<Record<string, string>>>
    >;
    respostasPorPerguntaAberta: Array<Record<string, string[]>>;
    respostasPorPerguntaFechada: Array<Record<string, string[]>>;
  }> {
    const questionario = await this.dataSource.query(
      `
  SELECT q.id, q.nome, e."clienteId"
  FROM questionario q
  JOIN evento e ON e.id = q."eventoId"
  WHERE q.id = $1::uuid AND q."deletedAt" IS NULL
  LIMIT 1
`,
      [id]
    );

    const dados = questionario[0];

    if (!dados) {
      throw new BadRequestException(
        this.i18n.t('web.ESTATISTICAS.QUESTIONARIO_NAO_ENCONTRADO', {
          lang: I18nContext.current().lang,
        })
      );
    }

    if (dados.clienteId !== clienteId) {
      throw new BadRequestException(
        this.i18n.t('web.ESTATISTICAS.ACESSO_NEGADO_QUESTIONARIO', {
          lang: I18nContext.current().lang,
        })
      );
    }

    const nome = dados.nome;

    const totalRespostasResultado = await this.dataSource.query(
      `
    SELECT COUNT(DISTINCT rp."participanteId") AS total
    FROM questionario_perguntas qp
    LEFT JOIN questionario_resposta_participante rp ON rp."perguntaId" = qp.id
    WHERE qp."questionarioId" = $1::uuid
  `,
      [id]
    );

    const numeroDeRespostas = parseInt(
      totalRespostasResultado[0]?.total || '0'
    );

    if (numeroDeRespostas === 0) {
      return {
        nome,
        numeroDeRespostas: 0,
        porcentagemPorPerguntaFechada: [],
        respostasPorPerguntaAberta: [],
        respostasPorPerguntaFechada: [],
      };
    }

    const porcentagemPorPerguntaFechadaResultado = await this.dataSource.query(
      `
    WITH respostas AS (
      SELECT
        qp.pergunta,
        o.opcao,
        COUNT(rp.*) AS total_opcao
      FROM questionario_perguntas qp
      JOIN questionario_pergunta_opcoes o ON o."perguntaId" = qp.id
      LEFT JOIN questionario_resposta_participante rp 
        ON rp."perguntaId" = qp.id AND rp."opcaoEscolhidaId" = o.id
      WHERE qp."questionarioId" = $1::uuid AND qp.aberta = false
      GROUP BY qp.pergunta, o.opcao
    ),
    total_por_pergunta AS (
      SELECT
        qp.pergunta,
        COUNT(DISTINCT rp."participanteId") AS total_participantes
      FROM questionario_perguntas qp
      LEFT JOIN questionario_resposta_participante rp ON rp."perguntaId" = qp.id
      WHERE qp."questionarioId" = $1::uuid AND qp.aberta = false
      GROUP BY qp.pergunta
    )
    SELECT
      r.pergunta,
      json_agg(
        json_build_object(
          r.opcao,
          CASE
            WHEN t.total_participantes = 0 THEN '0'
            ELSE ROUND((r.total_opcao * 100.0) / t.total_participantes)::text
          END
        )
      ) AS opcoes
    FROM respostas r
    JOIN total_por_pergunta t ON r.pergunta = t.pergunta
    GROUP BY r.pergunta
  `,
      [id]
    );

    const porcentagemPorPerguntaFechada =
      porcentagemPorPerguntaFechadaResultado.map((row) => ({
        [row.pergunta]: row.opcoes,
      }));

    const respostasPorPerguntaAbertaRaw = await this.dataSource.query(
      `
    SELECT qp.pergunta, rp.resposta
    FROM questionario_perguntas qp
    JOIN questionario_resposta_participante rp ON rp."perguntaId" = qp.id
    WHERE qp."questionarioId" = $1::uuid AND qp.aberta = true
  `,
      [id]
    );

    const respostasPorPerguntaAbertaMap = new Map<string, string[]>();
    for (const row of respostasPorPerguntaAbertaRaw) {
      if (!respostasPorPerguntaAbertaMap.has(row.pergunta)) {
        respostasPorPerguntaAbertaMap.set(row.pergunta, []);
      }
      respostasPorPerguntaAbertaMap.get(row.pergunta).push(row.resposta);
    }
    const respostasPorPerguntaAberta: Array<Record<string, string[]>> = [];
    for (const [
      pergunta,
      respostas,
    ] of respostasPorPerguntaAbertaMap.entries()) {
      respostasPorPerguntaAberta.push({ [pergunta]: respostas });
    }

    const respostasPorPerguntaFechadaRaw = await this.dataSource.query(
      `
    SELECT
      qp.pergunta,
      o.opcao
    FROM questionario_perguntas qp
    JOIN questionario_resposta_participante rp ON rp."perguntaId" = qp.id
    JOIN questionario_pergunta_opcoes o ON o.id = rp."opcaoEscolhidaId"
    WHERE qp."questionarioId" = $1::uuid AND qp.aberta = false
  `,
      [id]
    );

    const respostasPorPerguntaFechadaMap = new Map<string, string[]>();
    for (const row of respostasPorPerguntaFechadaRaw) {
      if (!respostasPorPerguntaFechadaMap.has(row.pergunta)) {
        respostasPorPerguntaFechadaMap.set(row.pergunta, []);
      }
      respostasPorPerguntaFechadaMap.get(row.pergunta).push(row.opcao);
    }
    const respostasPorPerguntaFechada: Array<Record<string, string[]>> = [];
    for (const [pergunta, opcoes] of respostasPorPerguntaFechadaMap.entries()) {
      respostasPorPerguntaFechada.push({ [pergunta]: opcoes });
    }

    return {
      nome,
      numeroDeRespostas,
      porcentagemPorPerguntaFechada,
      respostasPorPerguntaAberta,
      respostasPorPerguntaFechada,
    };
  }

 

  async contagemParticipantes(eventoId: string): Promise<{ total: number }> {
    const result = await this.dataSource.query(
      `
    SELECT COUNT(DISTINCT p.id) AS total
    FROM participante p
    JOIN evento_participantes ep ON ep."participanteId" = p.id
    WHERE p."deletedAt" IS NULL
      AND ep."eventoId" = $1
    `,
      [eventoId]
    );

    return { total: Number(result[0]?.total ?? 0) };
  }

  async obtemDadosAtividadePorId(
    atividadeId: string,
    clienteId: string
  ): Promise<{
    atividade: Atividade;
    reacoesPorCategoria: Record<string, number>;
    atividadeComentarios: AtividadeComentarios[];
  }> {
    const atividade = await this.atividadeRepository.findOne({
      where: {
        id: atividadeId,
        deletedAt: null,
      },
      relations: ['evento'],
    });

    if (!atividade) {
      throw new BadRequestException(
        this.i18n.t('web.ESTATISTICAS.ATIVIDADE_NAO_ENCONTRADA', {
          lang: I18nContext.current().lang,
        })
      );
    }

    if (clienteId != atividade.evento.clienteId) {
      throw new BadRequestException(
        this.i18n.t('web.ESTATISTICAS.ACESSO_NEGADO_CLIENTE', {
          lang: I18nContext.current().lang,
        })
      );
    }

    const reacoesPorCategoriaRaw = await this.dataSource.query(
      `
    SELECT c.nome, COUNT(*) AS total
    FROM atividade_reacoes ar
    JOIN atividade_reacao_categorias c ON ar."reacaoCategoriaId" = c.id
    WHERE ar."atividadeId" = $1
    GROUP BY c.nome
  `,
      [atividadeId]
    );

    const reacoesPorCategoria = reacoesPorCategoriaRaw.reduce(
      (
        acc: Record<string, number>,
        item: { nome: string; total: number | string }
      ) => {
        acc[item.nome] = Number(item.total);
        return acc;
      },
      {} as Record<string, number>
    );

    const atividadeComentarios = await this.atividadeComentariosRepository
      .createQueryBuilder('atividade_comentarios')
      .leftJoinAndSelect(
        'atividade_comentarios.likes',
        'atividade_comentario_relevancia'
      )
      .where('atividade_comentarios.atividadeId = :id', { id: atividadeId })
      .getMany();

    return {
      atividade,
      reacoesPorCategoria,
      atividadeComentarios,
    };
  }

  async obtemDadosGamificacaoPorId(gamificacaoId: string): Promise<any> {
    const resultados = await this.dataSource.query(
      `
    SELECT 
      g.id,
      g.ativo,
      g."numeroMissoes",
      g.premio,
      COALESCE(
        json_agg(DISTINCT jsonb_build_object('id', t.id, 'nome', t.nome)) 
        FILTER (WHERE t.id IS NOT NULL), 
        '[]'
      ) AS tags,
      COUNT(DISTINCT mp.id) FILTER (WHERE mp.concluida) AS "totalMissoesConcluidas",
      COUNT(DISTINCT mp.id) AS "totalMissoesAtribuidas"
    FROM gamificacao g
    LEFT JOIN gamificacao_tags_tag gt ON gt."gamificacaoId" = g.id
    LEFT JOIN tag t ON t.id = gt."tagId"
    LEFT JOIN missao_participante mp ON mp."missaoId" IN (
      SELECT m.id FROM missao m WHERE m."gamificacaoId" = g.id
    )
    WHERE g.id = $1
    GROUP BY g.id;
    `,
      [gamificacaoId]
    );

    if (resultados.length === 0) {
      throw new BadRequestException(
        this.i18n.t('web.ESTATISTICAS.GAMIFICACAO_NAO_ENCONTRADA', {
          lang: I18nContext.current().lang,
        })
      );
    }

    const resultado = resultados[0];

    return {
      ...resultado,
      totalMissoesConcluidas: Number(resultado.totalMissoesConcluidas),
      totalMissoesAtribuidas: Number(resultado.totalMissoesAtribuidas),
    };
  }

  async contagemComentarios(eventoId: string): Promise<number> {
    const result = await this.dataSource.query(
      `SELECT COUNT(*) FROM evento_comentarios WHERE "eventoId" = $1 AND "deletedAt" IS NULL`,
      [eventoId]
    );
    // result é array, resultado do COUNT estará em result[0].count
    return parseInt(result[0]?.count || '0', 10);
  }

  async contagemPatrocinadores(eventoId: string): Promise<number> {
    const result = await this.dataSource.query(
      `SELECT COUNT(*) FROM evento_patrocinadores WHERE "eventoId" = $1 AND "deletedAt" IS NULL`,
      [eventoId]
    );
    return parseInt(result[0]?.count || '0', 10);
  }

  async contagemAtividades(eventoId: string): Promise<number> {
    const result = await this.dataSource.query(
      `SELECT COUNT(*)::int AS total FROM atividade WHERE "eventoId" = $1 AND "deletedAt" IS NULL`,
      [eventoId]
    );
    return result[0]?.total || 0;
  }

  async contagemNoticias(eventoId: string): Promise<number> {
    const result = await this.dataSource.query(
      `
    SELECT COUNT(*)::int AS total
    FROM evento_avisos
    WHERE "eventoId" = $1
    AND "deletedAt" IS NULL
    `,
      [eventoId]
    );
    return result[0]?.total || 0;
  }

  async contagemParticipantesGamificacao(eventoId: string): Promise<number> {
    const result = await this.dataSource.query(
      `
    SELECT COUNT(DISTINCT mp."participanteId") AS total
    FROM missao_participante mp
    JOIN missao m ON m.id = mp."missaoId"
    JOIN gamificacao g ON g.id = m."gamificacaoId"
    WHERE g."eventoId" = $1
    `,
      [eventoId]
    );

    return parseInt(result[0]?.total || '0', 10);
  }

  async getEstatisticasEvento(
    eventoId: string,
    clienteId: string
  ): Promise<EstatisticasEventoReturn> {
    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId, deletedAt: null },
      relations: ['patrocinadores', 'avisos'],
    });

    if (!evento) {
      throw new BadRequestException(
        this.i18n.t('web.ESTATISTICAS.EVENTO_NAO_ENCONTRADO', {
          lang: I18nContext.current().lang,
        })
      );
    }

    if (evento.clienteId !== clienteId) {
      throw new BadRequestException(
        this.i18n.t('web.ESTATISTICAS.EVENTO_NAO_DISPONIVEL', {
          lang: I18nContext.current().lang,
        })
      );
    }

    const [
      dadosQuestionarios,
      totalParticipantes,
      totalComentarios,
      participantesGamificacao,
      totalPatrocinadores,
      totalAtividades,
      totalNoticias,
    ] = await Promise.all([
      this.obtemDadosGeraisQuestionarios(eventoId, clienteId),
      this.contagemParticipantes(eventoId),
      this.contagemComentarios(eventoId),
      this.contagemParticipantesGamificacao(eventoId),
      this.contagemPatrocinadores(eventoId),
      this.contagemAtividades(eventoId),
      this.contagemNoticias(eventoId),
    ]);

    const atividadesIds: string[] = (
      await this.dataSource.query(
        `
      SELECT id FROM atividade
      WHERE "eventoId" = $1 AND "deletedAt" IS NULL
      ORDER BY "dataInicio" ASC
      `,
        [eventoId]
      )
    ).map((row: any) => row.id);

    const questionariosIds: string[] = (
      await this.dataSource.query(
        `
      SELECT id FROM questionario
      WHERE "eventoId" = $1 AND ativo = true AND "deletedAt" IS NULL
      ORDER BY RANDOM()
      `,
        [eventoId]
      )
    ).map((row: any) => row.id);

    const gamificacoesRaw: { id: string }[] = await this.dataSource.query(
      `
    SELECT id FROM gamificacao
    WHERE "eventoId" = $1 AND ativo = true
    ORDER BY RANDOM()
    LIMIT 1
    `,
      [eventoId]
    );

    const [
      detalhesAtividades,
      /*detalhesQuestionarios,*/ detalhesGamificacoes,
    ] = await Promise.all([
      Promise.all(
        atividadesIds.map((id) => this.obtemDadosAtividadePorId(id, clienteId))
      ),
      // Promise.all(
      //   questionariosIds.map((id) =>
      //     this.obtemDadosIndividuaisQuestionario(id, clienteId)
      //   )
      // ),
      Promise.all(
        gamificacoesRaw.map((g) => this.obtemDadosGamificacaoPorId(g.id))
      ),
    ]);

    return {
      eventoId,
      participantes: {
        total: totalParticipantes,
        participanteGamificacao: participantesGamificacao,
      },
      questionarios: {
        respostasTotais: dadosQuestionarios.respostasTotais,
        // dadosQuestionarios: detalhesQuestionarios,
      },
      comentarios: { total: totalComentarios },
      patrocinadores: { total: totalPatrocinadores },
      atividades: {
        total: totalAtividades,
        dadosAtividades: detalhesAtividades,
      },
      noticias: { total: totalNoticias },
      gamificacoes: {
        total: gamificacoesRaw.length,
        dadoGamificacao: detalhesGamificacoes,
      },
    };
  }

  async getEstatisticasGeraisEvento(
    eventoId: string,
    clienteId: string
  ): Promise<any> {
    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId, deletedAt: null },
      relations: ['patrocinadores', 'avisos'],
    });

    if (!evento) {
      throw new BadRequestException(
        this.i18n.t('web.ESTATISTICAS.EVENTO_NAO_ENCONTRADO', {
          lang: I18nContext.current().lang,
        })
      );
    }

    if (evento.clienteId !== clienteId) {
      throw new BadRequestException(
        this.i18n.t('web.ESTATISTICAS.EVENTO_NAO_DISPONIVEL', {
          lang: I18nContext.current().lang,
        })
      );
    }

    const [
      dadosQuestionarios,
      totalParticipantes,
      totalComentarios,
      participantesGamificacao,
      totalPatrocinadores,
      totalAtividades,
      totalNoticias,
      totalMissoesCumpridas,
      totalMissoes,
    ] = await Promise.all([
      this.obtemDadosGeraisQuestionarios(eventoId, clienteId),
      this.contagemParticipantes(eventoId),
      this.contagemComentarios(eventoId),
      this.contagemParticipantesGamificacao(eventoId),
      this.contagemPatrocinadores(eventoId),
      this.contagemAtividades(eventoId),
      this.contagemNoticias(eventoId),
      this.dataSource
        .query(
          `
      SELECT COUNT(mp.id) AS total
      FROM missao_participante mp
      JOIN missao m ON m.id = mp."missaoId"
      JOIN gamificacao g ON g.id = m."gamificacaoId"
      WHERE mp.concluida = true
        AND g."eventoId" = $1
      `,
          [eventoId]
        )
        .then((res) => res[0]?.total || 0),
      this.dataSource
        .query(
          `
      SELECT COUNT(mp.id) AS total
      FROM missao_participante mp
      JOIN missao m ON m.id = mp."missaoId"
      JOIN gamificacao g ON g.id = m."gamificacaoId"
      WHERE g."eventoId" = $1
      `,
          [eventoId]
        )
        .then((res) => res[0]?.total || 0),
    ]);

    // Busca todas as atividades do evento ordenadas pela programação
    const atividades = await this.atividadeRepository.find({
      where: { eventoId, deletedAt: null },
      select: ['id', 'nome', 'dataInicio'],
      order: { dataInicio: 'ASC' },
    });

    // Para cada atividade, busca estatísticas individuais
    const atividadesDados = await Promise.all(
      atividades.map(async (atividade) => {
        const stats = await this.getEstatisticasGeraisAtividade(atividade.id);
        return {
          id: atividade.id,
          nome: atividade.nome,
          dataInicio: atividade.dataInicio,
          ...stats,
        };
      })
    );

    // Soma os totais
    const totalCheckins = atividadesDados.reduce(
      (acc, curr) => acc + curr.totalCheckins,
      0
    );
    const totalAtividadesAgenda = atividadesDados.reduce(
      (acc, curr) => acc + curr.totalParticipacoes,
      0
    );
    const totalPerguntas = atividadesDados.reduce(
      (acc, curr) => acc + curr.totalPerguntas,
      0
    );
    const totalPerguntasLidas = atividadesDados.reduce(
      (acc, curr) => acc + curr.totalPerguntasLidas,
      0
    );

    return {
      nomeEvento: evento.nome,
      totalParticipantes,
      respostasTotaisQuestionarios: dadosQuestionarios.respostasTotais,
      totalComentarios,
      totalMissoes,
      totalMissoesCumpridas,
      totalCheckins,
      totalPerguntas,
      totalPerguntasLidas,
      totalAtividadesAgenda,
      totalPatrocinadores,
      totalNoticias,
      totalAtividades,
      atividadesDados,
    };
  }

  async getEstatisticasGeraisAtividade(atividadeId: string): Promise<{
    totalCheckins: number;
    totalParticipacoes: number;
    totalPerguntas: number;
    totalPerguntasLidas: number;
  }> {
    // Verifica se a atividade existe e não foi excluída
    const atividade = await this.atividadeRepository.findOne({
      where: { id: atividadeId, deletedAt: null },
    });

    if (!atividade) {
      throw new BadRequestException(
        this.i18n.t('web.ESTATISTICAS.ATIVIDADE_NAO_ENCONTRADA', {
          lang: I18nContext.current().lang,
        })
      );
    }

    const [
      totalCheckins,
      totalParticipacoes,
      totalPerguntas,
      totalPerguntasLidas,
    ] = await Promise.all([
      // Check-ins via QR Code
      this.dataSource
        .query(
          `
        SELECT COUNT(qcp.id)::int AS total
        FROM qrcode_confirmacao_presenca qcp
        WHERE qcp."atividadeId" = $1
        `,
          [atividadeId]
        )
        .then((res) => res[0]?.total || 0),

      // Participações na atividade
      this.dataSource
        .query(
          `
        SELECT COUNT(ap.id)::int AS total
        FROM atividade_participante ap
        WHERE ap."atividadeId" = $1
        `,
          [atividadeId]
        )
        .then((res) => res[0]?.total || 0),

      // Perguntas (duvidas) feitas para a atividade
      this.dataSource
        .query(
          `
        SELECT COUNT(d.id)::int AS total
        FROM duvida d
        WHERE d."atividadeId" = $1
        `,
          [atividadeId]
        )
        .then((res) => res[0]?.total || 0),

      // Perguntas lidas para a atividade
      this.dataSource
        .query(
          `
        SELECT COUNT(d.id)::int AS total
        FROM duvida d
        WHERE d."atividadeId" = $1 AND d."lida" = true
        `,
          [atividadeId]
        )
        .then((res) => res[0]?.total || 0),
    ]);

    return {
      totalCheckins,
      totalParticipacoes,
      totalPerguntas,
      totalPerguntasLidas,
    };
  }

  async getEstatisticasPerguntas(
    eventoId: string,
    clienteId: string
  ): Promise<{
    atividadesPerguntas: Array<{
      id: string;
      nome: string;
      dataInicio: Date;
      totalPerguntas: number;
      totalPerguntasLidas: number;
      perguntas: Array<{
        id: string;
        duvida: string;
        lida: boolean;
        participanteId: string;
        createdAt: Date;
      }>;
    }>;
    totalPerguntas: number;
    totalPerguntasLidas: number;
  }> {
    const evento = await this.eventoRepository.findOneBy({
      id: eventoId,
      deletedAt: null,
    });

    if (!evento) {
      throw new BadRequestException(
        this.i18n.t('web.ESTATISTICAS.EVENTO_NAO_ENCONTRADO', {
          lang: I18nContext.current().lang,
        })
      );
    }

    if (evento.clienteId != clienteId) {
      throw new BadRequestException(
        this.i18n.t('web.ESTATISTICAS.ACESSO_NEGADO_CLIENTE', {
          lang: I18nContext.current().lang,
        })
      );
    }
    // Busca todas as atividades do evento ordenadas pela programação
    const atividades = await this.atividadeRepository.find({
      where: { eventoId, deletedAt: null },
      select: ['id', 'nome', 'dataInicio'],
      order: { dataInicio: 'ASC' },
    });

    // Para cada atividade, busca o total de perguntas feitas, lidas e todas as perguntas
    const atividadesPerguntas = await Promise.all(
      atividades.map(async (atividade) => {
        const [totalPerguntas, totalPerguntasLidas, perguntas] =
          await Promise.all([
            this.dataSource
              .query(
                `
            SELECT COUNT(d.id)::int AS total
            FROM duvida d
            WHERE d."atividadeId" = $1
            `,
                [atividade.id]
              )
              .then((res) => res[0]?.total || 0),
            this.dataSource
              .query(
                `
            SELECT COUNT(d.id)::int AS total
            FROM duvida d
            WHERE d."atividadeId" = $1 AND d."lida" = true
            `,
                [atividade.id]
              )
              .then((res) => res[0]?.total || 0),
            this.dataSource.query(
              `
            SELECT id, duvida, lida, "participanteId", "createdAt"
            FROM duvida
            WHERE "atividadeId" = $1
            ORDER BY "createdAt" ASC
            `,
              [atividade.id]
            ),
          ]);

        return {
          id: atividade.id,
          nome: atividade.nome,
          dataInicio: atividade.dataInicio,
          totalPerguntas,
          totalPerguntasLidas,
          perguntas,
        };
      })
    );

    // Soma o total de perguntas feitas e lidas em todas as atividades
    const totalPerguntas = atividadesPerguntas.reduce(
      (acc, curr) => acc + curr.totalPerguntas,
      0
    );
    const totalPerguntasLidas = atividadesPerguntas.reduce(
      (acc, curr) => acc + curr.totalPerguntasLidas,
      0
    );

    return {
      atividadesPerguntas,
      totalPerguntas,
      totalPerguntasLidas,
    };
  }

  async getDadosComentariosEvento(
    eventoId: string,
    clienteId: string
  ): Promise<ComentariosEventoDados> {
    const [evento, totalComentarios, totalParticipantesResult, comentariosRaw] =
      await Promise.all([
        this.eventoRepository.findOne({
          where: { id: eventoId, clienteId: clienteId, deletedAt: null },
        }),
        this.contagemComentarios(eventoId),
        this.dataSource.query(
          `SELECT COUNT(DISTINCT "participanteId") as total FROM evento_participantes WHERE "eventoId" = $1`,
          [eventoId]
        ),
        this.dataSource.query(
          `
            SELECT "mensagem", "createdAt"
            FROM "evento_comentarios"
            WHERE "eventoId" = $1 AND "deletedAt" IS NULL
            ORDER BY "createdAt" ASC
            `,
          [eventoId]
        ),
      ]);

    if (!evento) {
      throw new BadRequestException(
        this.i18n.t('web.ESTATISTICAS.EVENTO_NAO_ENCONTRADO_OU_INACESSIVEL', {
          lang: I18nContext.current().lang,
        })
      );
    }
    const totalParticipantes = parseInt(
      totalParticipantesResult[0]?.total || '0',
      10
    );

    const agrupadosTemp: { [chaveDia: string]: ComentarioItem[] } = {};

    comentariosRaw.forEach(
      (comentario: { mensagem: string; createdAt: Date }) => {
        const data = new Date(comentario.createdAt);
        const diaFormatado = data.toLocaleDateString('pt', {
          day: '2-digit',
          month: '2-digit',
        });
        const horaFormatada = data.toLocaleTimeString('pt', {
          hour: '2-digit',
          minute: '2-digit',
        });
        const chaveDia = `Dia ${diaFormatado}`;

        if (!agrupadosTemp[chaveDia]) {
          agrupadosTemp[chaveDia] = [];
        }

        agrupadosTemp[chaveDia].push({
          timestamp: horaFormatada,
          mensagem: comentario.mensagem || '[Comentário vazio]',
        });
      }
    );

    const comentariosPorDia: ComentariosPorDia[] = Object.keys(
      agrupadosTemp
    ).map((chaveDia) => ({
      dia: chaveDia,
      comentarios: agrupadosTemp[chaveDia],
      totalComentariosDia: agrupadosTemp[chaveDia].length,
    }));

    return {
      nomeEvento: evento.nome,
      totalComentarios: totalComentarios,
      totalParticipantes: totalParticipantes,
      comentariosPorDia: comentariosPorDia,
    };
  }
}
