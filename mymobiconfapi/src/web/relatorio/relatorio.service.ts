import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { QuestionarioRelatorioService } from './services/questionario-relatorio.service';
import { EstatisticaEventoRelatorioService } from './services/estatisticas-evento-relatorio.service';
import * as Papa from 'papaparse';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { QuestionarioRespostaParticipante } from 'src/core/entities/questionario/questionario-resposta-participante.entity';
import { Repository } from 'typeorm';
import { QuestionarioPerguntas } from 'src/core/entities/questionario/questionario-perguntas.entity';
import { Questionario } from 'src/core/entities/questionario/questionario.entity';
import { EstatisticaService } from '../estatisticas/estatisticas.service';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { QrCodeConfirmacaoPresenca } from 'src/core/entities/qrcode/qrcode_confirmacao_presenca';
import { QrCodeEstandePresenca } from 'src/core/entities/qrcode/qrcode_estande_presenca.entity';
import { EventoEstandes } from 'src/core/entities/evento/evento-estandes.entity';
import { EventoParticipante } from 'src/core/entities/evento/evento-participante.entity';
import { ParticipanteDados } from 'src/core/entities/participante/participante-dados.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { RelatorioCoreService } from './services/relatorio-core.service';
import { TipoRelatorio } from './services/relatorio-factory.service';
import { ComentariosEventoRelatorioService } from './services/comentarios-evento-relatorio.service';
import { EventoComentarios } from '../../core/entities/evento/evento-comentarios.entity';
import { ComentariosService } from '../comentarios/comentarios.service';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

@Injectable()
export class RelatorioService {
  constructor(
    private readonly questionarioRelatorioService: QuestionarioRelatorioService,
    private readonly estatisticaEventoRelatorioService: EstatisticaEventoRelatorioService,
    private readonly comentariosEventoRelatorioService: ComentariosEventoRelatorioService,
    private readonly relatorioCore: RelatorioCoreService,
    private readonly cryptoService: CryptoService,
    private readonly estatisticasService: EstatisticaService,
    private readonly comentariosService: ComentariosService,
    @InjectRepository(QuestionarioRespostaParticipante)
    private respostaRepository: Repository<QuestionarioRespostaParticipante>,
    @InjectRepository(Questionario)
    private questionarioRepository: Repository<Questionario>,
    @InjectRepository(QuestionarioPerguntas)
    private readonly perguntaRepository: Repository<QuestionarioPerguntas>,
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectRepository(Atividade)
    private readonly atividadeRepository: Repository<Atividade>,
    @InjectRepository(QrCodeConfirmacaoPresenca)
    private readonly qrCodeConfirmacaoRepository: Repository<QrCodeConfirmacaoPresenca>,
    @InjectRepository(QrCodeEstandePresenca)
    private readonly qrCodeEstandePresencaRepository: Repository<QrCodeEstandePresenca>,
    @InjectRepository(EventoEstandes)
    private readonly eventoEstandesRepository: Repository<EventoEstandes>,
    @InjectRepository(EventoParticipante)
    private readonly eventoParticipanteRepository: Repository<EventoParticipante>,
    @InjectRepository(ParticipanteDados)
    private readonly participanteDadosRepository: Repository<ParticipanteDados>,
    private readonly appI18n: AppI18nService
  ) {}

  async gerarPdfRelatorioQuestionario(
    questionarioId: string,
    clienteId: string
  ): Promise<Buffer> {
    return this.questionarioRelatorioService.gerarPdfRelatorioQuestionario(
      questionarioId,
      clienteId
    );
  }

  async streamTabelaQuestionarioCSV(
    questionarioId: string,
    organizador: ClienteOrganizadores,
    res: any
  ) {
    const questionario = await this.questionarioRepository.findOne({
      where: { id: questionarioId },
      relations: ['evento'],
    });
    if (!questionario)
      throw new NotFoundException(
        this.appI18n.t('web.RELATORIO.QUESTIONARIO_NAO_ENCONTRADO')
      );

    if (organizador.clienteId != questionario.evento.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.RELATORIO.ACESSO_NEGADO_CLIENTE')
      );
    }

    const perguntas = await this.perguntaRepository.find({
      where: { questionarioId },
      order: { createdAt: 'ASC' },
    });

    const cabecalhos = perguntas.map((p) => p.pergunta);
    const perguntaIdToTexto = Object.fromEntries(
      perguntas.map((p) => [p.id, p.pergunta])
    );

    const columns = [...cabecalhos];
    const nomeArquivo = `relatorio-${questionario.nome.replace(/\s+/g, '-').toLowerCase()}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${nomeArquivo}`);

    res.write(Papa.unparse([columns], { header: false }) + '\n');

    const respostas = await this.respostaRepository
      .createQueryBuilder('resposta')
      .innerJoinAndSelect('resposta.participante', 'participante')
      .innerJoinAndSelect('participante.dados', 'dadosParticipante')
      .leftJoinAndSelect('resposta.opcaoEscolhida', 'opcao')
      .where('resposta.perguntaId IN (:...perguntaIds)', {
        perguntaIds: perguntas.map((p) => p.id),
      })
      .orderBy('participante.id', 'ASC')
      .getMany();

    const mapaParticipantes = new Map<
      string,
      { respostas: Record<string, string> }
    >();

    for (const resposta of respostas) {
      const participanteId = resposta.participante.id;
      if (!mapaParticipantes.has(participanteId)) {
        mapaParticipantes.set(participanteId, { respostas: {} });
      }
      const participante = mapaParticipantes.get(participanteId)!;
      const perguntaTexto = perguntaIdToTexto[resposta.perguntaId];
      participante.respostas[perguntaTexto] =
        resposta.resposta || resposta.opcaoEscolhida?.opcao || '';
    }

    for (const participante of mapaParticipantes.values()) {
      const linha = [
        ...cabecalhos.map((pergunta) => participante.respostas[pergunta] ?? ''),
      ];
      res.write(Papa.unparse([linha], { header: false }) + '\n');
    }

    res.end();
  }

  async gerarPdfRelatorioEstatisticaEvento(
    eventoId: string,
    clienteId: string
  ): Promise<Buffer> {
    return this.estatisticaEventoRelatorioService.gerarPdfRelatorioEstatisticaEvento(
      eventoId,
      clienteId
    );
  }

  async streamEstatisticasAtividadesCSV(
    eventoId: string,
    organizador: ClienteOrganizadores,
    res: any
  ) {
    const dadosEvento =
      await this.estatisticasService.getEstatisticasGeraisEvento(
        eventoId,
        organizador.clienteId
      );

    if (
      !dadosEvento.atividadesDados ||
      dadosEvento.atividadesDados.length === 0
    ) {
      throw new NotFoundException(
        this.appI18n.t('web.RELATORIO.NENHUMA_ATIVIDADE')
      );
    }

    const columns = [
      this.appI18n.t('web.RELATORIO.COLUNAS_ATIVIDADES.NOME'),
      this.appI18n.t('web.RELATORIO.COLUNAS_ATIVIDADES.DATA'),
      this.appI18n.t('web.RELATORIO.COLUNAS_ATIVIDADES.HORARIO'),
      this.appI18n.t('web.RELATORIO.COLUNAS_ATIVIDADES.ADICOES_AGENDA'),
      this.appI18n.t('web.RELATORIO.COLUNAS_ATIVIDADES.CHECKINS'),
      this.appI18n.t('web.RELATORIO.COLUNAS_ATIVIDADES.PERGUNTAS_REALIZADAS'),
      this.appI18n.t('web.RELATORIO.COLUNAS_ATIVIDADES.PERGUNTAS_LIDAS'),
    ];

    const nomeArquivo = `estatisticas-atividades-${dadosEvento.nomeEvento.replace(/\s+/g, '-').toLowerCase()}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${nomeArquivo}`);

    res.write(Papa.unparse([columns], { header: false }) + '\n');

    for (const atividadeDados of dadosEvento.atividadesDados) {
      const dataInicio = new Date(atividadeDados.dataInicio);

      const dataFormatada = dataInicio.toLocaleDateString('pt');
      const horarioInicio = dataInicio.toLocaleTimeString('pt', {
        hour: '2-digit',
        minute: '2-digit',
      });

      const linha = [
        atividadeDados.nome,
        dataFormatada,
        horarioInicio,
        atividadeDados.totalParticipacoes?.toString() || '0',
        atividadeDados.totalCheckins?.toString() || '0',
        atividadeDados.totalPerguntas?.toString() || '0',
        atividadeDados.totalPerguntasLidas?.toString() || '0',
      ];

      res.write(Papa.unparse([linha], { header: false }) + '\n');
    }

    res.end();
  }

  async streamEstatisticasGeraisEventoCSV(
    eventoId: string,
    organizador: ClienteOrganizadores,
    res: any
  ) {
    // Usa o getEstatisticasGeraisEvento
    const dadosEvento =
      await this.estatisticasService.getEstatisticasGeraisEvento(
        eventoId,
        organizador.clienteId
      );

    const columns = [
      this.appI18n.t('web.RELATORIO.COLUNAS_GERAIS.METRICA'),
      this.appI18n.t('web.RELATORIO.COLUNAS_GERAIS.VALOR'),
    ];
    const nomeArquivo = `estatisticas-gerais-${dadosEvento.nomeEvento.replace(/\s+/g, '-').toLowerCase()}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${nomeArquivo}`);

    // Escreve o cabeçalho
    res.write(Papa.unparse([columns], { header: false }) + '\n');

    // Corrige o valor dos participantes - se for objeto, extrai o total
    let totalParticipantesValor = '0';
    if (
      typeof dadosEvento.totalParticipantes === 'object' &&
      dadosEvento.totalParticipantes !== null
    ) {
      totalParticipantesValor =
        dadosEvento.totalParticipantes.total?.toString() || '0';
    } else {
      totalParticipantesValor =
        dadosEvento.totalParticipantes?.toString() || '0';
    }

    // Dados sem categoria - apenas Métrica e Valor
    const todasLinhas = [
      [
        this.appI18n.t('web.RELATORIO.METRICAS.PARTICIPANTES'),
        totalParticipantesValor,
      ],
      [
        this.appI18n.t('web.RELATORIO.METRICAS.ATIVIDADES'),
        dadosEvento.totalAtividades?.toString() || '0',
      ],
      [
        this.appI18n.t('web.RELATORIO.METRICAS.PATROCINADORES'),
        dadosEvento.totalPatrocinadores?.toString() || '0',
      ],
      [
        this.appI18n.t('web.RELATORIO.METRICAS.NOTICIAS'),
        dadosEvento.totalNoticias?.toString() || '0',
      ],
      [
        this.appI18n.t('web.RELATORIO.METRICAS.CHECKINS'),
        dadosEvento.totalCheckins?.toString() || '0',
      ],
      [
        this.appI18n.t('web.RELATORIO.METRICAS.ADICOES_AGENDA'),
        dadosEvento.totalAtividadesAgenda?.toString() || '0',
      ],
      [
        this.appI18n.t('web.RELATORIO.METRICAS.RESPOSTAS_QUESTIONARIOS'),
        dadosEvento.respostasTotaisQuestionarios?.toString() || '0',
      ],
      [
        this.appI18n.t('web.RELATORIO.METRICAS.COMENTARIOS'),
        dadosEvento.totalComentarios?.toString() || '0',
      ],
      [
        this.appI18n.t('web.RELATORIO.METRICAS.PERGUNTAS_REALIZADAS'),
        dadosEvento.totalPerguntas?.toString() || '0',
      ],
      [
        this.appI18n.t('web.RELATORIO.METRICAS.PERGUNTAS_LIDAS'),
        dadosEvento.totalPerguntasLidas?.toString() || '0',
      ],
      [
        this.appI18n.t('web.RELATORIO.METRICAS.MISSOES_CONCLUIDAS'),
        `${dadosEvento.totalMissoesCumpridas || 0}/${dadosEvento.totalMissoes || 0}`,
      ],
    ];

    // Escreve todas as linhas
    for (const linha of todasLinhas) {
      res.write(Papa.unparse([linha], { header: false }) + '\n');
    }

    res.end();
  }

  async streamCheckinsRealizadosCSV(
    eventoId: string,
    organizador: ClienteOrganizadores,
    res: any
  ) {
    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId, clienteId: organizador.clienteId },
    });

    if (!evento) {
      throw new NotFoundException(
        this.appI18n.t('web.RELATORIO.EVENTO_NAO_ENCONTRADO')
      );
    }

    const nomeArquivo = `checkins-realizados-${evento.nome.replace(/\s+/g, '-').toLowerCase()}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${nomeArquivo}`);

    const columns = [
      this.appI18n.t('web.RELATORIO.COLUNAS_CHECKINS.ATIVIDADE'),
      this.appI18n.t('web.RELATORIO.COLUNAS_CHECKINS.DATA'),
      this.appI18n.t('web.RELATORIO.COLUNAS_CHECKINS.HORARIO'),
      this.appI18n.t('web.RELATORIO.COLUNAS_CHECKINS.NOME'),
      this.appI18n.t('web.RELATORIO.COLUNAS_CHECKINS.EMAIL'),
    ];
    res.write(Papa.unparse([columns], { header: false }) + '\n');

    try {
      const queryBuilder = this.qrCodeConfirmacaoRepository
        .createQueryBuilder('checkin')
        .innerJoinAndSelect('checkin.atividade', 'atividade')
        .innerJoinAndSelect('checkin.usuariosConfirmado', 'participante')
        .innerJoinAndSelect('participante.dados', 'dados')
        .where('atividade.eventoId = :eventoId', { eventoId })
        .andWhere('atividade.deletedAt IS NULL')
        .orderBy('atividade.dataInicio', 'ASC')
        .addOrderBy('atividade.nome', 'ASC');

      const checkinsCount = await queryBuilder.getCount();

      if (checkinsCount === 0) {
        // Escrever mensagem no CSV
        res.write(
          `"${this.appI18n.t('web.RELATORIO.NENHUM_CHECKIN')}","","","",""\n`
        );
        res.end();
        return;
      }

      // Processar em lotes
      const batchSize = 500;
      let processed = 0;

      for (let i = 0; i < checkinsCount; i += batchSize) {
        const checkins = await queryBuilder.skip(i).take(batchSize).getMany();

        for (const checkin of checkins) {
          const { atividade, usuariosConfirmado } = checkin;

          if (!atividade || !usuariosConfirmado || !usuariosConfirmado.dados) {
            continue;
          }

          const dataInicio = new Date(atividade.dataInicio);
          const dataFim = new Date(atividade.dataFim);

          const dataFormatada = dataInicio.toLocaleDateString('pt');
          const horarioInicio = dataInicio.toLocaleTimeString('pt', {
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'America/Sao_Paulo',
          });
          const horarioFim = dataFim.toLocaleTimeString('pt', {
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'America/Sao_Paulo',
          });

          let nome = 'N/A';
          let email = 'N/A';

          try {
            // Descriptografar nome e email
            nome =
              this.cryptoService.descriptografaMaoDupla(
                usuariosConfirmado.dados.nome
              ) || 'N/A';
            email =
              this.cryptoService.descriptografaMaoDupla(
                usuariosConfirmado.dados.email
              ) || 'N/A';
          } catch (error) {
            // Tentar usar os dados diretamente se não estiverem criptografados
            nome = usuariosConfirmado.dados.nome || 'N/A';
            email = usuariosConfirmado.dados.email || 'N/A';
          }

          const linha = [
            atividade.nome,
            dataFormatada,
            `${horarioInicio} - ${horarioFim}`,
            nome,
            email,
          ];

          res.write(Papa.unparse([linha], { header: false }) + '\n');
          processed++;
        }

        // Pequena pausa para não sobrecarregar
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
    } catch (error) {
      // Escrever erro no CSV
      res.write(
        `"${this.appI18n.t('web.RELATORIO.ERRO_GERAR', { args: { erro: error.message } })}","","","",""\n`
      );
    }

    res.end();
  }

  async streamCheckinsEstandesCSV(
    eventoId: string,
    organizador: ClienteOrganizadores,
    res: any
  ) {
    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId, clienteId: organizador.clienteId },
    });

    if (!evento) {
      throw new NotFoundException(
        this.appI18n.t('web.RELATORIO.EVENTO_NAO_ENCONTRADO')
      );
    }

    const nomeArquivo = `checkins-estandes-${evento.nome.replace(/\s+/g, '-').toLowerCase()}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${nomeArquivo}`);

    const columns = [
      this.appI18n.t('web.RELATORIO.COLUNAS_CHECKINS_ESTANDE.ESTANDE'),
      this.appI18n.t('web.RELATORIO.COLUNAS_CHECKINS_ESTANDE.DATA'),
      this.appI18n.t('web.RELATORIO.COLUNAS_CHECKINS_ESTANDE.HORARIO'),
      this.appI18n.t('web.RELATORIO.COLUNAS_CHECKINS_ESTANDE.NOME'),
      this.appI18n.t('web.RELATORIO.COLUNAS_CHECKINS_ESTANDE.EMAIL'),
    ];
    res.write(Papa.unparse([columns], { header: false }) + '\n');

    try {
      const queryBuilder = this.qrCodeEstandePresencaRepository
        .createQueryBuilder('checkin')
        .innerJoinAndSelect('checkin.estande', 'estande')
        .innerJoinAndSelect('checkin.participante', 'participante')
        .innerJoinAndSelect('participante.dados', 'dados')
        .where('estande.eventoId = :eventoId', { eventoId })
        .andWhere('estande.deletedAt IS NULL')
        .orderBy('estande.nome', 'ASC')
        .addOrderBy('checkin.createdAt', 'ASC');

      const checkinsCount = await queryBuilder.getCount();

      if (checkinsCount === 0) {
        // Escrever mensagem no CSV
        res.write(
          `"${this.appI18n.t('web.RELATORIO.NENHUM_CHECKIN')}","","","",""\n`
        );
        res.end();
        return;
      }

      // Processar em lotes
      const batchSize = 500;
      let processed = 0;

      for (let i = 0; i < checkinsCount; i += batchSize) {
        const checkins = await queryBuilder.skip(i).take(batchSize).getMany();

        for (const checkin of checkins) {
          const { estande, participante } = checkin;

          if (!estande || !participante || !participante.dados) {
            continue;
          }

          const createdAt = new Date(checkin.createdAt);

          const dataFormatada = createdAt.toLocaleDateString('pt');
          const horario = createdAt.toLocaleTimeString('pt', {
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'America/Sao_Paulo',
          });

          let nome = 'N/A';
          let email = 'N/A';

          try {
            // Descriptografar nome e email
            nome =
              this.cryptoService.descriptografaMaoDupla(
                participante.dados.nome
              ) || 'N/A';
            email =
              this.cryptoService.descriptografaMaoDupla(
                participante.dados.email
              ) || 'N/A';
          } catch (error) {
            // Tentar usar os dados diretamente se não estiverem criptografados
            nome = participante.dados.nome || 'N/A';
            email = participante.dados.email || 'N/A';
          }

          const linha = [
            estande.nome,
            dataFormatada,
            horario,
            nome,
            email,
          ];

          res.write(Papa.unparse([linha], { header: false }) + '\n');
          processed++;
        }

        // Pequena pausa para não sobrecarregar
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
    } catch (error) {
      // Escrever erro no CSV
      res.write(
        `"${this.appI18n.t('web.RELATORIO.ERRO_GERAR', { args: { erro: error.message } })}","","","",""\n`
      );
    }

    res.end();
  }

  async gerarPdfRankingEstandes(
    eventoId: string,
    clienteId: string
  ): Promise<Buffer> {
    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId, clienteId },
    });

    if (!evento) {
      throw new NotFoundException(
        this.appI18n.t('web.RELATORIO.EVENTO_NAO_ENCONTRADO')
      );
    }

    // Agrupa e conta presenças por estande
    const rankingRaw = await this.eventoEstandesRepository
      .createQueryBuilder('estande')
      .leftJoin('estande.presencas', 'presenca')
      .select('estande.id', 'id')
      .addSelect('estande.nome', 'nome')
      .addSelect('COUNT(presenca.id)', 'totalVisitas')
      .where('estande.eventoId = :eventoId', { eventoId })
      .andWhere('estande.deletedAt IS NULL')
      .groupBy('estande.id')
      .addGroupBy('estande.nome')
      .orderBy('COUNT(presenca.id)', 'DESC')
      .addOrderBy('estande.nome', 'ASC')
      .getRawMany();

    const ranking = rankingRaw
      .map((item) => ({
        id: item.id,
        nome: item.nome,
        totalVisitas: parseInt(item.totalVisitas, 10) || 0,
      }))
      .sort((a, b) => b.totalVisitas - a.totalVisitas || a.nome.localeCompare(b.nome));

    return this.relatorioCore.gerarRelatorio(TipoRelatorio.ESTANDES_RANKING, {
      nomeEvento: evento.nome,
      ranking,
    });
  }

  async gerarPdfRelatorioComentarios(
    eventoId: string,
    clienteId: string
  ): Promise<Buffer> {
    return this.comentariosEventoRelatorioService.gerarPdfRelatorioComentarios(
      eventoId,
      clienteId
    );
  }

  async streamComentariosPivotCSV(
    eventoId: string,
    organizador: ClienteOrganizadores,
    res: any // res: Response
  ) {
    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId, clienteId: organizador.clienteId },
    });
    if (!evento) {
      throw new NotFoundException(
        this.appI18n.t('web.RELATORIO.EVENTO_NAO_ENCONTRADO')
      );
    }

    const comentarios =
      await this.comentariosService.encontrarTodosComentariosEvento(
        eventoId,
        organizador.clienteId
      );

    const comentariosPorDia: { [dia: string]: string[] } = {};
    const diasOrdenados: string[] = [];

    comentarios.sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    comentarios.forEach((comentario: EventoComentarios) => {
      const data = new Date(comentario.createdAt);
      const diaFormatado = data.toLocaleDateString('pt', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
      if (!comentariosPorDia[diaFormatado]) {
        comentariosPorDia[diaFormatado] = [];
        diasOrdenados.push(diaFormatado);
      }
      if (comentario.mensagem && comentario.mensagem.trim().length > 0) {
        comentariosPorDia[diaFormatado].push(comentario.mensagem);
      }
    });

    const nomeArquivo = `relatorio-comentarios-${evento.nome.replace(/\s+/g, '-').toLowerCase()}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=${nomeArquivo}`);

    const cabecalhos = diasOrdenados;
    res.write(Papa.unparse([cabecalhos], { header: false }) + '\n');

    let maxLinhas = 0;
    if (diasOrdenados.length > 0) {
      maxLinhas = Math.max(
        ...diasOrdenados.map((dia) => comentariosPorDia[dia].length)
      );
    }

    for (let i = 0; i < maxLinhas; i++) {
      const linha = cabecalhos.map((dia) => {
        return comentariosPorDia[dia][i] || '';
      });
      res.write(Papa.unparse([linha], { header: false }) + '\n');
    }
    res.end();
  }
}
