import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { MissaoParticipante } from 'src/core/entities/gamificacao/missao-participante.entity';
import { NumeroSorteado } from 'src/core/entities/gamificacao/numero-sorteado.entity';
import { NumeroSorteio } from 'src/core/entities/gamificacao/numero-sorteio.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { getCurrentDayEnd } from 'src/core/utils/date-helper';
import {LessThanOrEqual, Repository } from 'typeorm';
import { EncerrarSorteioDto } from './dto/encerrar-sorteio.dto';
import { Gamificacao } from 'src/core/entities/gamificacao/gamificacao.entity';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

@Injectable()
export class SorteioService {
  constructor(
    @InjectRepository(NumeroSorteio)
    private readonly sorteioRepository: Repository<NumeroSorteio>,

    @InjectRepository(Gamificacao)
    private readonly gamificacaoRepository: Repository<Gamificacao>,

    @InjectRepository(Participante)
    private readonly participanteRepository: Repository<Participante>,


    @InjectRepository(MissaoParticipante)
    private readonly missaoParticipanteRepository: Repository<MissaoParticipante>,

    @InjectRepository(NumeroSorteado)
    private readonly numeroSorteadoRepository: Repository<NumeroSorteado>,

    private readonly cryptoService: CryptoService,
    private readonly appI18n: AppI18nService
  ) {}

  async obtemDadosSorteio(gamificacaoId: string, clienteId: string) {
    const gamificacao = await this.gamificacaoRepository.findOne({
      where: {
        id: gamificacaoId,
      },
      relations: ['tags', 'evento'],
    });

    if (!gamificacao) {
      throw new BadRequestException(
        this.appI18n.t('web.SORTEIO.CONFIGURACAO_ACESSO_NEGADO')
      );
    }

    if (gamificacao.evento.clienteId != clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.SORTEIO.ACESSO_NEGADO_CLIENTE')
      );
    }

    const [missoesParticipantes, numerosSorteio] = await Promise.all([
      this.missaoParticipanteRepository.find({
        where: { missao: { gamificacaoId: gamificacao.id } },
        relations: ['missao'],
      }),
      this.sorteioRepository
        .createQueryBuilder('numero')
        .leftJoinAndSelect('numero.numeroSorteado', 'numeroSorteado')
        .leftJoinAndSelect('numero.participante', 'participante')
        .leftJoinAndSelect('participante.dados', 'dados')
        .where('numero.gamificacaoId = :gamificacaoId', {
          gamificacaoId: gamificacao.id,
        })
        .andWhere((qb) => {
          // Subquery para pegar o primeiro (menor createdAt) número por participante
          const subQuery = qb
            .subQuery()
            .select('MIN(subNumero.createdAt)')
            .from('numero_sorteio', 'subNumero')
            .where('subNumero.participanteId = participante.id')
            .andWhere('subNumero.gamificacaoId = :gamificacaoId')
            .getQuery();
          return 'numero.createdAt = ' + subQuery;
        })
        .getMany(),
    ]);

    return {
      statistics: {
        totalMissoesConcluidas:
          missoesParticipantes.filter((missao) => missao.concluida).length ?? 0,
        totalMissoesAtribuidas: missoesParticipantes.length ?? 0,
        totalParticipantesSorteio: numerosSorteio.length ?? 0,
        tags: gamificacao.tags ?? [],
      },
      data: {
        numerosSorteio: numerosSorteio.map((numero) => {
          return {
            ...numero,
            participante: {
              id: numero.participante.id,
              dados: {
                nome: this.cryptoService.descriptografaMaoDupla(
                  numero.participante.dados.nome
                ),
              },
            },
          };
        }),
        numerosSorteados: numerosSorteio.filter(
          (numero) => numero.numeroSorteado && numero.numeroSorteado.length > 0
        ),
      },
    };
  }

  async encerrarSorteio(
    encerrarSorteioDto: EncerrarSorteioDto,
    gamificacaoId: string,
    organizador: ClienteOrganizadores
  ) {
    const gamificacao = await this.gamificacaoRepository.findOne({
      where: {
        id: gamificacaoId,
      },
      relations: ['evento'],
    });

    if (!gamificacao) {
      throw new BadRequestException(
        this.appI18n.t('web.SORTEIO.GAMIFICACAO_NAO_EXISTE')
      );
    }

    if (!gamificacao.ativo) {
      throw new BadRequestException(
        this.appI18n.t('web.SORTEIO.GAMIFICACAO_ENCERRADA')
      );
    }

    if (gamificacao.evento.clienteId != organizador.clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.SORTEIO.ACESSO_NEGADO_CLIENTE')
      );
    }

    let promises = [];
    encerrarSorteioDto.numerosSorteados.forEach((numero) =>
      promises.push(
        this.numeroSorteadoRepository.save({
          numeroSorteioId: numero.numeroId,
          resgatado: numero.resgatado,
        })
      )
    );

    gamificacao.ativo = !gamificacao.ativo;
    gamificacao.updatedBy = organizador.id;
    promises.push(this.gamificacaoRepository.save(gamificacao));

    await Promise.all(promises);

    return this.appI18n.t('web.SORTEIO.ENCERRADO_SUCESSO');
  }

  async getParticipanteSorteado(gamificacaoId: string, clienteId: string) {
    const gamificacao = await this.gamificacaoRepository.findOne({
      where: {
        id: gamificacaoId,
      },
      relations: ['tags', 'missoes', 'missoes.missaoCategoria', 'evento'],
    });

    if (!gamificacao) {
      throw new BadRequestException(
        this.appI18n.t('web.SORTEIO.GAMIFICACAO_NAO_ENCONTRADA')
      );
    }

    if (gamificacao.evento.clienteId != clienteId) {
      throw new BadRequestException(
        this.appI18n.t('web.SORTEIO.ACESSO_NEGADO_CLIENTE')
      );
    }

    const dataHojeFim = getCurrentDayEnd();

    const missoesParticipantes = await this.missaoParticipanteRepository.find({
      where: {
        dia: LessThanOrEqual(dataHojeFim.toDateString()),
        missao: {
          gamificacaoId: gamificacaoId,
        },
      },
      relations: ['missao', 'missao.missaoCategoria'],
    });

    const missoesPorParticipante = missoesParticipantes.reduce<
      Record<string, MissaoParticipante[]>
    >((acc, mp) => {
      if (!acc[mp.participanteId]) {
        acc[mp.participanteId] = [];
      }
      acc[mp.participanteId].push(mp);
      return acc;
    }, {});

    // Filtra os participantes que possuem todas as missões concluídas
    const participantesComTudoConcluido = Object.keys(
      missoesPorParticipante
    ).filter((participanteId) =>
      missoesPorParticipante[participanteId].every((mp) => mp.concluida)
    );

    function shuffleArray<T>(array: T[]): T[] {
      for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
      }
      return array;
    }

    const participantesSelecionados = shuffleArray(
      participantesComTudoConcluido
    ).slice(0, 15);

    const dadosParticipantesPromises = participantesSelecionados.map(
      (participanteId) =>
        this.participanteRepository.findOne({
          where: { id: participanteId },
          relations: ['dados'],
        })
    );

    const dadosParticipantes = await Promise.all(dadosParticipantesPromises);

    const participantesDescriptografados = dadosParticipantes.map(
      (participante) => {
        return {
          nome: this.cryptoService.descriptografaMaoDupla(
            participante.dados.nome
          ),
          email: this.cryptoService.descriptografaMaoDupla(
            participante.dados.email
          ),
        };
      }
    );
    return participantesDescriptografados;
  }
}
