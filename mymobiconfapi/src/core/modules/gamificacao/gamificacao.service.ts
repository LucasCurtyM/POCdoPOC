import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Between,
  LessThanOrEqual,
  Not,
  Repository,
  MoreThanOrEqual,
  DataSource,
  EntityManager,
} from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Evento } from '../../../core/entities/evento/evento.entity';
import { Gamificacao } from '../../../core/entities/gamificacao/gamificacao.entity';
import { MissaoParticipante } from '../../../core/entities/gamificacao/missao-participante.entity';
import { Missao } from '../../../core/entities/gamificacao/missao.entity';
import { NumeroSorteio } from '../../../core/entities/gamificacao/numero-sorteio.entity';
import { ParticipanteAcoes } from '../../../core/entities/gamificacao/participante-acoes.entity';
import { ParticipanteAcaoCategoriaEnum } from '../../enum/participante-acao-categoria.enum';
import { MissaoCategoriaEnum } from '../../enum/missao-categoria.enum';
import { ParticipanteAcoesCategoria } from '../../../core/entities/gamificacao/participante-acoes-categoria.entity';
import {
  getCurrentDayEnd,
  getCurrentDayStart,
} from '../../../core/utils/date-helper';
import { Participante } from '../../../core/entities/participante/participante.entity';
import { MissaoCategoria } from '../../../core/entities/gamificacao/missao-categoria.entity';
import { AppI18nService } from '../../i18n/app-i18n.service';

@Injectable()
export class GamificacaoService {

  constructor(
    @InjectRepository(Gamificacao)
    private readonly gamificacaoRepository: Repository<Gamificacao>,

    @InjectRepository(MissaoParticipante)
    private readonly missaoParticipanteRepository: Repository<MissaoParticipante>,

    @InjectRepository(Missao)
    private readonly missaoRepository: Repository<Missao>,

    @InjectRepository(MissaoCategoria)
    private readonly missaoCategoriaRepository: Repository<MissaoCategoria>,

    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,

    @InjectRepository(NumeroSorteio)
    private readonly sorteioRepository: Repository<NumeroSorteio>,

    @InjectRepository(ParticipanteAcoes)
    private readonly participanteAcoesRepository: Repository<ParticipanteAcoes>,

    @InjectRepository(ParticipanteAcoesCategoria)
    private readonly participanteAcoesCategoriaRepository: Repository<ParticipanteAcoesCategoria>,

    @InjectRepository(Participante)
    private readonly participanteRepository: Repository<Participante>,

    private readonly dataSource: DataSource,

    private readonly eventEmitter: EventEmitter2,

    private readonly appI18n: AppI18nService
  ) { }

  async gerarMissoesParaParticipante(
    eventoId: string,
    participante: Participante,
    manager?: EntityManager,
  ) {
    const gamificacaoRepo = manager
      ? manager.getRepository(Gamificacao)
      : this.gamificacaoRepository;
    const missaoParticipanteRepo = manager
      ? manager.getRepository(MissaoParticipante)
      : this.missaoParticipanteRepository;
    const missaoRepo = manager
      ? manager.getRepository(Missao)
      : this.missaoRepository;

    const gamificacao = await gamificacaoRepo.findOne({
      where: { eventoId },
      order: { createdAt: 'DESC' },
      relations: ['evento'],
    });

    if (!gamificacao) {
      return this.appI18n.t('core.GAMIFICACAO.CONFIG_NAO_ENCONTRADA');
    }

    const missoesParticipanteExistentes =
      await missaoParticipanteRepo.find({
        where: {
          participanteId: participante.id,
          missao: { gamificacaoId: gamificacao.id },
        },
        relations: ['missao'],
      });

    if (missoesParticipanteExistentes.length > 0) {
      return this.appI18n.t('core.GAMIFICACAO.MISSOES_JA_ATRIBUIDAS');
    }

    const missoes = await missaoRepo.find({
      where: { gamificacaoId: gamificacao.id },
    });

    const missoesParticipante = missoes.map((missao, indice) => {
      return {
        progresso: 0,
        concluida: false,
        missaoId: missao.id,
        dia: missao.dia,
        participanteId: participante.id,
      } as MissaoParticipante;
    });

    const missaoParticipantePromises = missoesParticipante.map(
      (missaoParticipante) =>
        missaoParticipanteRepo.save(missaoParticipante)
    );

    await Promise.all(missaoParticipantePromises);

    this.eventEmitter.emit('acao.participante-perfil', {
      participante: participante,
    });
  }

  async registrarAcao(
    participanteId: string,
    acaoCategoria: ParticipanteAcaoCategoriaEnum,
    entidadeId: string,
    eventoId: string
  ): Promise<void> {
    const acaoCategoriaEntity =
      await this.participanteAcoesCategoriaRepository.findOneBy({
        nome: acaoCategoria,
      });

    await this.participanteAcoesRepository.save({
      participanteId,
      acaoCategoriaId: acaoCategoriaEntity.id,
      entidadeId,
      eventoId,
    });

    this.eventEmitter.emit('acao.registrada', {
      participanteId,
      eventoId,
    });
  }

  private obtemAcoesSemRedundancia(
    acoes: ParticipanteAcoes[],
    acaoCategoria: ParticipanteAcaoCategoriaEnum,
    acaoReversa: ParticipanteAcaoCategoriaEnum
  ) {
    const acoesSemRedundancia = [] as ParticipanteAcoes[];
    const entidadesMarcadas = [];

    acoes.forEach((acao) => {
      const { entidadeId } = acao;
      const entidadeMarcada = entidadesMarcadas.includes(entidadeId);
      if (entidadeMarcada) return;

      entidadesMarcadas.push(entidadeId);
      const acoesPrincipais = acoes.filter(
        (acao) =>
          acao.participanteAcoesCategoria.nome == acaoCategoria &&
          entidadeId == acao.entidadeId
      );
      const acoesReversas = acoes.filter(
        (acao) =>
          acao.participanteAcoesCategoria.nome == acaoReversa &&
          entidadeId == acao.entidadeId
      );
      if (acoesPrincipais.length > acoesReversas.length) {
        const acoesNaoChecadas = acoesPrincipais.filter(
          (acao) => acao.checked == false
        );
        //  =
        acoesNaoChecadas.forEach((acao) => {
          acoesSemRedundancia.push(acao);
        });
      }
    });
    return acoesSemRedundancia;
  }

  private calculaProgresso(
    missaoParticipante: MissaoParticipante,
    acoes: ParticipanteAcoes[],
    acaoCategoria: ParticipanteAcaoCategoriaEnum,
  ) {
    if (acoes.length == 0) {
      return missaoParticipante;
    }

    const countPos = acoes.filter(
      (acao) => acao.participanteAcoesCategoria.nome == acaoCategoria,
    ).length;

    const countNeg = acoes.length - countPos;

    let novoProgresso =
      missaoParticipante.progresso + countPos - countNeg;

    if (novoProgresso < 0) {
      novoProgresso = 0;
    }

    const missaoN = missaoParticipante.missao.n;
    const missaoConcluida = novoProgresso >= missaoN;

    if (missaoConcluida) {
      novoProgresso = missaoN;
    }

    const missaoParticipanteAtualizada = {
      ...missaoParticipante,
      concluida: missaoConcluida,
      progresso: novoProgresso,
    };

    return missaoParticipanteAtualizada;
  }

  private calculaProgressoN(
    acoes: ParticipanteAcoes[],
    missaoParticipante: MissaoParticipante
  ) {
    const missaoParticipanteAtualizada = missaoParticipante;

    const progressoAtual = acoes.length + missaoParticipante.progresso;
    const progressoRestante = missaoParticipante.missao.n - progressoAtual;
    if (progressoRestante <= 0) {
      missaoParticipanteAtualizada.concluida = true;
      missaoParticipanteAtualizada.progresso = missaoParticipante.missao.n;
      return missaoParticipanteAtualizada;
    }

    missaoParticipanteAtualizada.progresso = progressoAtual;
    return missaoParticipanteAtualizada;
  }

  private calculaProgressoEspecifico(
    acoes: ParticipanteAcoes[],
    missaoParticipante: MissaoParticipante
  ) {
    const missaoParticipanteAtualizada = missaoParticipante;

    const acaoEspecifica = acoes.find(
      (acao) => acao.entidadeId == missaoParticipante.missao.entidadeId
    );
    if (acaoEspecifica) {
      missaoParticipanteAtualizada.concluida = true;
      missaoParticipanteAtualizada.progresso = missaoParticipante.missao.n;
    }

    return missaoParticipanteAtualizada;
  }

  private calculaProgressoPorCategoria(
    missaoParticipante: MissaoParticipante,
    participanteAcoes: ParticipanteAcoes[]
  ) {
    const categoria = missaoParticipante.missao.missaoCategoria.nome;
    switch (categoria) {
      case MissaoCategoriaEnum.PerguntarAtividade: {
        const acoesFiltradas = participanteAcoes.filter(
          (acao) =>
            acao.participanteAcoesCategoria.nome ==
            ParticipanteAcaoCategoriaEnum.PerguntarAtividade ||
            acao.participanteAcoesCategoria.nome ==
            ParticipanteAcaoCategoriaEnum.RemoverPerguntaAtividade
        );

        const missaoParticipanteAtualizada = this.calculaProgresso(
          missaoParticipante,
          acoesFiltradas,
          ParticipanteAcaoCategoriaEnum.PerguntarAtividade
        );

        return missaoParticipanteAtualizada;
      }
      case MissaoCategoriaEnum.ComentarAtividade: {
        const acoesFiltradas = participanteAcoes.filter(
          (acao) =>
            acao.participanteAcoesCategoria.nome ==
            ParticipanteAcaoCategoriaEnum.ComentarAtividade
        );

        const missaoParticipanteAtualizada = this.calculaProgressoN(
          acoesFiltradas,
          missaoParticipante
        );

        return missaoParticipanteAtualizada;
      }
      case MissaoCategoriaEnum.ComentarEvento: {
        const acoesFiltradas = participanteAcoes.filter(
          (acao) =>
            acao.participanteAcoesCategoria.nome ==
            ParticipanteAcaoCategoriaEnum.ComentarEvento ||
            acao.participanteAcoesCategoria.nome ==
            ParticipanteAcaoCategoriaEnum.RemoverComentarioEvento
        );

        const missaoAtualizada = this.calculaProgresso(
          missaoParticipante,
          acoesFiltradas,
          ParticipanteAcaoCategoriaEnum.ComentarEvento
        );
        return missaoAtualizada;
      }
      case MissaoCategoriaEnum.ResponderQuestionario: {
        const acoesFiltradas = participanteAcoes.filter(
          (acao) =>
            acao.participanteAcoesCategoria.nome ==
            ParticipanteAcaoCategoriaEnum.ResponderQuestionario &&
            acao.checked == false
        );

        const missaoParticipanteAtualizada = this.calculaProgressoN(
          acoesFiltradas,
          missaoParticipante
        );

        return missaoParticipanteAtualizada;
      }
      case MissaoCategoriaEnum.CheckinAtividade: {
        const acoesFiltradas = participanteAcoes.filter(
          (acao) =>
            acao.participanteAcoesCategoria.nome ==
            ParticipanteAcaoCategoriaEnum.CheckinAtividade &&
            acao.checked == false
        );

        const missaoParticipanteAtualizada = this.calculaProgressoN(
          acoesFiltradas,
          missaoParticipante
        );

        return missaoParticipanteAtualizada;
      }
      case MissaoCategoriaEnum.CheckinEstande: {
        const acoesFiltradas = participanteAcoes.filter(
          (acao) =>
            acao.participanteAcoesCategoria.nome ==
            ParticipanteAcaoCategoriaEnum.CheckinEstande &&
            acao.checked == false
        );

        const missaoParticipanteAtualizada = this.calculaProgressoN(
          acoesFiltradas,
          missaoParticipante
        );

        return missaoParticipanteAtualizada;
      }
      case MissaoCategoriaEnum.ReagirAtividade: {
        const acoesFiltradas = participanteAcoes.filter(
          (acao) =>
            acao.participanteAcoesCategoria.nome ==
            ParticipanteAcaoCategoriaEnum.ReagirAtividade &&
            acao.checked == false
        );

        const missaoParticipanteAtualizada = this.calculaProgressoN(
          acoesFiltradas,
          missaoParticipante
        );

        return missaoParticipanteAtualizada;
      }
      case MissaoCategoriaEnum.LikeComentario: {
        const acoesFiltradas = participanteAcoes.filter(
          (acao) =>
            acao.participanteAcoesCategoria.nome ==
            ParticipanteAcaoCategoriaEnum.LikeComentario ||
            acao.participanteAcoesCategoria.nome ==
            ParticipanteAcaoCategoriaEnum.DislikeComentario
        );

        const missaoAtualizada = this.calculaProgresso(
          missaoParticipante,
          acoesFiltradas,
          ParticipanteAcaoCategoriaEnum.LikeComentario
        );
        return missaoAtualizada;
      }

      case MissaoCategoriaEnum.AdicionarAAgenda: {
        const acoesFiltradas = participanteAcoes.filter(
          (acao) =>
            acao.participanteAcoesCategoria.nome ==
            ParticipanteAcaoCategoriaEnum.AdicionarAAgenda ||
            acao.participanteAcoesCategoria.nome ==
            ParticipanteAcaoCategoriaEnum.RemoverDaAgenda
        );

        const missaoAtualizada = this.calculaProgresso(
          missaoParticipante,
          acoesFiltradas,
          ParticipanteAcaoCategoriaEnum.AdicionarAAgenda
        );
        return missaoAtualizada;
      }
    }
  }

  async atualizarProgressoMissao(
    participanteId: string,
    eventoId: string,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const participante = await manager.findOne(Participante, {
        where: { id: participanteId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!participante) {
        return;
      }

      const eventoRepo = manager.getRepository(Evento);
      const sorteioRepo = manager.getRepository(NumeroSorteio);
      const missaoParticipanteRepo = manager.getRepository(MissaoParticipante);
      const participanteAcoesRepo = manager.getRepository(ParticipanteAcoes);

      const evento = await eventoRepo.findOne({
        where: { id: eventoId },
        relations: ['gamificacoes'],
      });

      // Sem gamificações associadas ao evento
      if (!evento || !evento.gamificacoes || !evento.gamificacoes[0]) {
        return;
      }

      // Por enquanto será um array com um elemento apenas
      const gamificacaoId = evento.gamificacoes[0].id;

      const possuiNumero = await sorteioRepo.findOneBy({
        participanteId,
        gamificacaoId,
      });

      // Participante já concluiu as missões
      if (possuiNumero) {
        return;
      }

      const dataHojeInicioUtc = getCurrentDayStart();
      const dataHojeFimUtc = getCurrentDayEnd();

      const countMissoes = await missaoParticipanteRepo.count({
        where: {
          participanteId,
          missao: { gamificacaoId },
        },
      });

      if (countMissoes === 0) {
        await this.gerarMissoesParaParticipante(
          eventoId,
          participante,
          manager,
        );
      }

      const [missoesParticipante, acoesParticipante] = await Promise.all([
        missaoParticipanteRepo.find({
          where: {
            participanteId,
            concluida: false,
            dia: LessThanOrEqual(dataHojeFimUtc.toISOString()),
            missao: {
              missaoCategoria: {
                nome: Not(MissaoCategoriaEnum.PreencherPerfil),
              },
              gamificacao: { eventoId },
            },
          },
          relations: [
            'missao',
            'missao.missaoCategoria',
            'missao.gamificacao',
          ],
          order: { progresso: 'DESC', dia: 'ASC' },
        }),
        participanteAcoesRepo.find({
          where: {
            participanteId,
            eventoId,
            checked: false,
          },
          relations: ['participanteAcoesCategoria'],
        }),
      ]);

      const missoesParticipanteSemRedundancia = missoesParticipante.filter(
        (item, index, self) =>
          index ===
          self.findIndex(
            (t) =>
              t.missao.missaoCategoria.id ===
              item.missao.missaoCategoria.id,
          ),
      );

      let missoesPromises = [];
      missoesParticipanteSemRedundancia.forEach((missaoParticipante) => {
        const missaoParticipanteAtualizada =
          this.calculaProgressoPorCategoria(
            missaoParticipante,
            acoesParticipante,
          );
        missoesPromises.push(
          missaoParticipanteRepo.save(missaoParticipanteAtualizada),
        );
      });

      let participanteAcoesPromises = acoesParticipante.map((acao) =>
        participanteAcoesRepo.save({ ...acao, checked: true }),
      );

      await Promise.all([
        ...missoesPromises,
        ...participanteAcoesPromises,
      ]);
    });

    this.eventEmitter.emit('participante.numero_sorteio', {
      participanteId: participanteId,
      eventoId: eventoId,
    });
  }

  async verificarConclusaoMissoes(participanteId: string, eventoId: string) {
    await this.dataSource.transaction(async (manager) => {
      // Lock participante
      const participante = await manager.findOne(Participante, {
        where: { id: participanteId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!participante) return;

      const eventoRepo = manager.getRepository(Evento);
      const missaoParticipanteRepo = manager.getRepository(MissaoParticipante);

      const evento = await eventoRepo.findOne({
        where: { id: eventoId },
        relations: ['gamificacoes'],
      });

      if (!evento.gamificacoes[0]) {
        return this.appI18n.t('core.GAMIFICACAO.CONFIG_NAO_ENCONTRADA');
      }

      const gamificacaoId = evento.gamificacoes[0].id;

      const missoesParticipante = await missaoParticipanteRepo
        .createQueryBuilder('missao_participante')
        .innerJoin('missao_participante.missao', 'missao')
        .innerJoin('missao.gamificacao', 'gamificacao')
        .where('missao_participante.participanteId = :participanteId', {
          participanteId,
        })
        .andWhere('gamificacao.id = :gamificacaoId', { gamificacaoId })
        .setQueryRunner(manager.queryRunner)
        .getMany();

      const totalMissoes = evento.gamificacoes[0].numeroMissoes;

      const missoesConcluidas = missoesParticipante.filter(
        (missaoParticipante) => missaoParticipante.concluida,
      );

      if (missoesConcluidas.length === totalMissoes) {
        await this.criarSorteio(participanteId, gamificacaoId, manager);
      }
    });
  }

  private async criarSorteio(
    participanteId: string,
    gamificacaoId: string,
    manager: EntityManager,
  ) {
    const sorteioRepo = manager.getRepository(NumeroSorteio);
    const possuiNumero = await sorteioRepo.findOneBy({
      participanteId,
      gamificacaoId,
    });

    if (possuiNumero) {
      return this.appI18n.t('core.GAMIFICACAO.PARTICIPANTE_JA_CONCLUIU');
    }

    let numero: string;
    do {
      numero = this.gerarNumeroAleatorio();
    } while (await this.numeroJaExiste(numero, gamificacaoId, manager));

    await sorteioRepo.save({
      numero,
      participanteId,
      gamificacaoId,
    });
  }

  private gerarNumeroAleatorio(): string {
    return Math.floor(10000 + Math.random() * 90000).toString();
  }

  private async numeroJaExiste(
    numero: string,
    gamificacaoId: string,
    manager: EntityManager,
  ): Promise<boolean> {
    const sorteioRepo = manager.getRepository(NumeroSorteio);
    const sorteioExistente = await sorteioRepo.findOne({
      where: { numero, gamificacaoId },
    });
    return !!sorteioExistente;
  }

  async verificaPerfilPreenchido(participante: Participante): Promise<any> {
    return await this.dataSource.transaction(async (manager) => {
      const p = await manager.findOne(Participante, {
        where: { id: participante.id },
        relations: ['dados', 'dados.escolaridade', 'dados.setor'],
      });

      if (!p || !p.dados) {
        return false;
      }

      const missaoCategoriaRepo = manager.getRepository(MissaoCategoria);
      const missaoParticipanteRepo = manager.getRepository(MissaoParticipante);

      const categoria = await missaoCategoriaRepo.findOneBy({
        nome: MissaoCategoriaEnum.PreencherPerfil,
      });

      if (!categoria) {
        return false;
      }

      const missoesParticipantePerfil = await missaoParticipanteRepo.find({
        where: {
          participanteId: participante.id,
          concluida: false,
          missao: {
            missaoCategoria: {
              id: categoria.id,
            },
          },
        },
        relations: ['missao', 'missao.missaoCategoria'],
      });

      if (!missoesParticipantePerfil || missoesParticipantePerfil.length === 0)
        return false;

      const dados = p.dados;

      const perfilCompletamentePreenchido =
        dados.nome &&
        dados.cidade &&
        dados.escolaridade &&
        dados.setor &&
        dados.estado &&
        dados.telefone &&
        dados.pais;

      if (perfilCompletamentePreenchido) {
        await missaoParticipanteRepo.save(
          missoesParticipantePerfil.map((missaoParticipante) => {
            return {
              ...missaoParticipante,
              concluida: true,
              progresso: missaoParticipante.missao.n,
            };
          }),
        );

        this.eventEmitter.emit('participante.verifica_todas_missoes', {
          participanteId: participante.id,
        });
        return true;
      }
      return false;
    });
  }

  async handleAllMissions(participanteId: string): Promise<void> {
    const subscribedEvents = await this.eventoRepository
      .createQueryBuilder('evento')
      .where('evento.ativo = true')
      .andWhere('evento.deletedAt IS NULL')
      .leftJoin('evento.participantes', 'evento_participantes')
      .leftJoinAndSelect('evento.endereco', 'endereco_evento')
      .andWhere('evento_participantes.participanteId = :participanteId', {
        participanteId,
      })
      .getMany();

    subscribedEvents.forEach((event) =>
      this.eventEmitter.emit('participante.numero_sorteio', {
        participanteId,
        eventoId: event.id,
      })
    );
  }
}
