import { BadRequestException, Injectable } from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MissaoParticipante } from '../../core/entities/gamificacao/missao-participante.entity';
import { Evento } from '../../core/entities/evento/evento.entity';
import { NumeroSorteio } from '../../core/entities/gamificacao/numero-sorteio.entity';
import { plainToInstance } from 'class-transformer';
import { Gamificacao } from '../../core/entities/gamificacao/gamificacao.entity';
import { GamificacaoService as CoreGamificacaoService } from '../../core/modules/gamificacao/gamificacao.service';
import { Participante } from '../../core/entities/participante/participante.entity';

@Injectable()
export class GamificacaoService {
  constructor(
    @InjectRepository(MissaoParticipante)
    private readonly missaoParticipanteRepository: Repository<MissaoParticipante>,

    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,

    @InjectRepository(NumeroSorteio)
    private readonly numeroSorteioRepository: Repository<NumeroSorteio>,

    @InjectRepository(Participante)
    private readonly participanteRepository: Repository<Participante>,

    private readonly coreGamificacaoService: CoreGamificacaoService,

    private readonly appI18n: AppI18nService
  ) { }
  async obtemGamificacaoParticipante(
    participanteId: string,
    eventoId: string
  ) {
    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId },
      relations: ['gamificacoes'],
    });
    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('mobile.GAMIFICACAO.EVENTO_NAO_EXISTE')
      );
    }

    const gamificacaoAtiva = evento.gamificacoes[0];
    if (!gamificacaoAtiva) {
      return {
        temGamificacao: false,
        gamificacao: null,
        missoesParticipante: null,
        numero: null,
      };
    }

    const [missoesParticipante, numero] = await Promise.all([
      this.missaoParticipanteRepository
        .createQueryBuilder('missao_participante')
        .innerJoinAndSelect('missao_participante.missao', 'missao')
        .innerJoinAndSelect('missao.missaoCategoria', 'missao_categoria')
        .where('missao_participante.participanteId = :participanteId', {
          participanteId,
        })
        .andWhere('missao.gamificacaoId = :gamificacaoId', {
          gamificacaoId: gamificacaoAtiva.id,
        })
        .orderBy('missao_participante.progresso', 'ASC')
        .addOrderBy('missao_participante.createdAt', 'ASC')
        .getMany(),
      this.numeroSorteioRepository.findOneBy({
        participanteId,
        gamificacaoId: gamificacaoAtiva.id,
      }),
    ]);

    if (missoesParticipante.length === 0) {
      const participante = await this.participanteRepository.findOneBy({
        id: participanteId,
      });

      if (participante) {
        await this.coreGamificacaoService.gerarMissoesParaParticipante(
          eventoId,
          participante
        );
        return this.obtemGamificacaoParticipante(participanteId, eventoId);
      }

      throw new BadRequestException(
        this.appI18n.t('mobile.GAMIFICACAO.SEM_MISSOES')
      );
    }

    return {
      temGamificacao: true,
      gamificacao: plainToInstance(Gamificacao, gamificacaoAtiva),
      missoesParticipante: plainToInstance(
        MissaoParticipante,
        missoesParticipante
      ),
      numero: numero ? numero.numero : null,
    };
  }
}
