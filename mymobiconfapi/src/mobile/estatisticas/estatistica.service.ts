import { Injectable, BadRequestException } from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { EstatisticaParticipanteReturn } from './interface/estatistica-participante';
import { ParticipanteDados } from 'src/core/entities/participante/participante-dados.entity';
import { EventoComentarios } from 'src/core/entities/evento/evento-comentarios.entity';
import { Duvida } from 'src/core/entities/duvida/duvida.entity';
import { AtividadeParticipante } from 'src/core/entities/atividade/atividade-participante.entity';
import { QuestionarioRespostaParticipante } from 'src/core/entities/questionario/questionario-resposta-participante.entity';
import { Evento } from 'src/core/entities/evento/evento.entity';
import { Questionario } from 'src/core/entities/questionario/questionario.entity';
import { Participante } from 'src/core/entities/participante/participante.entity';

@Injectable()
export class EstatisticaService {
  constructor(
    @InjectRepository(Participante)
    private readonly participanteRepository: Repository<Participante>,
    @InjectRepository(Evento)
    private readonly eventoRepository: Repository<Evento>,
    @InjectRepository(Questionario)
    private readonly questionarioRepository: Repository<Questionario>,
    private readonly cryptoService: CryptoService,
    private readonly appI18n: AppI18nService
  ) {}

  async getEstatisticasCompletas(
    eventoId: string,
    participanteId: string
  ): Promise<EstatisticaParticipanteReturn> {
    const evento = await this.eventoRepository.findOne({
      where: { id: eventoId },
    });
    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('mobile.ESTATISTICAS.EVENTO_NAO_ENCONTRADO')
      );
    }

    const participante = await this.participanteRepository.findOne({
      where: { id: participanteId },
      relations: ['dados'],
      select: ['id'],
    });
    if (!participante || !participante.dados) {
      throw new BadRequestException(
        this.appI18n.t('mobile.ESTATISTICAS.PARTICIPANTE_NAO_ENCONTRADO')
      );
    }

    const nome = this.cryptoService.descriptografaMaoDupla(
      participante.dados.nome
    );

    const totalComentarios = await this.participanteRepository.manager.count(
      EventoComentarios,
      {
        where: { eventoId, participanteId },
      }
    );

    const duvidasDoEvento = await this.participanteRepository.manager.find(
      Duvida,
      {
        where: { eventoId, participanteId },
        select: ['lida'],
      }
    );
    const totalDuvidas = duvidasDoEvento.length;
    const duvidasLidas = duvidasDoEvento.filter((d) => d.lida).length;

    const totalAtividadesInscritas = await this.participanteRepository.manager
      .createQueryBuilder(AtividadeParticipante, 'ap')
      .leftJoin('ap.atividade', 'atividade')
      .where('ap.participanteId = :participanteId', { participanteId })
      .andWhere('atividade.eventoId = :eventoId', { eventoId })
      .getCount();

    const totalCheckIns = await this.participanteRepository.manager
      .createQueryBuilder('qrcode_confirmacao_presenca', 'q')
      .leftJoin('q.atividade', 'atividade')
      .where('q.participanteId = :participanteId', { participanteId })
      .andWhere('atividade.eventoId = :eventoId', { eventoId })
      .getCount();

    const perfilPreenchido = this.verificarPreenchimentoPerfil(
      participante.dados
    );

    const questionariosDoEvento = await this.questionarioRepository.find({
      where: { evento: { id: eventoId }, deletedAt: null },
      relations: ['perguntas'],
      select: ['id'],
    });
    const respostas = await this.participanteRepository.manager.find(
      QuestionarioRespostaParticipante,
      {
        where: { participanteId },
        relations: ['pergunta'],
        select: ['id', 'resposta', 'opcaoEscolhidaId', 'pergunta'],
      }
    );
    const totalQuestionariosRespondidos = this.contarQuestionariosRespondidos(
      questionariosDoEvento,
      respostas
    );
    const totalEstandesVisitados = await this.participanteRepository.manager
      .createQueryBuilder()
      .from('qrcode_estande_presenca', 'qep')
      .innerJoin('evento_estandes', 'e', 'e.id = qep.estandeId')
      .where('qep.participanteId = :participanteId', { participanteId })
      .andWhere('e.eventoId = :eventoId', { eventoId })
      .getCount();

    return {
      nomeParticipante: nome,
      totalComentarios,
      duvidas: {
        total: totalDuvidas,
        lidas: duvidasLidas,
      },
      totalAtividadesInscritas,
      totalCheckIns,
      perfilPreenchido,
      totalQuestionariosRespondidos,
      totalEstandesVisitados,
    };
  }

  private verificarPreenchimentoPerfil(
    participante: ParticipanteDados
  ): boolean {
    const camposObrigatorios: (keyof ParticipanteDados)[] = [
      'nome',
      'email',
      'telefone',
      'estado',
      'cidade',
      'setor',
      'escolaridade',
    ];

    return camposObrigatorios.every((campo) => {
      const valor = participante[campo];
      return (
        valor !== null && valor !== undefined && valor.toString().trim() !== ''
      );
    });
  }

  private contarQuestionariosRespondidos(
    questionarios: Questionario[],
    respostas: QuestionarioRespostaParticipante[]
  ): number {
    let totalCompletos = 0;

    for (const questionario of questionarios) {
      if (!questionario.perguntas?.length) {
        continue;
      }

      const todasRespondidas = questionario.perguntas.every((pergunta) => {
        const resposta = respostas.find((r) => r.pergunta?.id === pergunta.id);
        return resposta && (resposta.resposta || resposta.opcaoEscolhidaId);
      });

      if (todasRespondidas) {
        totalCompletos++;
      }
    }

    return totalCompletos;
  }
}
