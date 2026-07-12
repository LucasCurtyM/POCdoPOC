import { BadRequestException, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { InjectRepository } from '@nestjs/typeorm';
import { AtividadeReacaoCategorias } from 'src/core/entities/atividade/atividade-reacao-categorias.entity';
import { AtividadeReacoes } from 'src/core/entities/atividade/atividade-reacoes.entity';
import { Atividade } from 'src/core/entities/atividade/atividade.entity';
import { Repository } from 'typeorm';
import { CriarAtividadeReacoesDto } from './dto/criar-atividade-avaliacoes.dto';
import { ParticipanteAcaoCategoriaEnum } from 'src/core/enum/participante-acao-categoria.enum';

@Injectable()
export class ReacoesService {
    constructor(
        @InjectRepository(Atividade)
        private readonly atividadeRepository: Repository<Atividade>,
        @InjectRepository(AtividadeReacoes)
        private readonly atividadeReacoesRepository: Repository<AtividadeReacoes>,
        @InjectRepository(AtividadeReacaoCategorias)
        private readonly atividadeReacaoCategoriasRepository: Repository<AtividadeReacaoCategorias>,
        private readonly eventEmitter: EventEmitter2,
        private readonly appI18n: AppI18nService
    ) { }
    async createAtividadeReacao(
        createAtividadeReacao: CriarAtividadeReacoesDto,
        idParticipante: string
    ): Promise<string> {
        const [atividade, reacaoCategoria] = await Promise.all([
            this.atividadeRepository.findOne({
                where: { id: createAtividadeReacao.atividadeId, deletedAt: null },
            }),
            this.atividadeReacaoCategoriasRepository.findOne({
                where: { id: createAtividadeReacao.reacaoCategoriaId },
            }),
        ]);
        if (!atividade) {
            throw new BadRequestException(
                this.appI18n.t('mobile.REACOES.ATIVIDADE_NAO_ENCONTRADA')
            );
        }
        if (!reacaoCategoria) {
            throw new BadRequestException(
                this.appI18n.t('mobile.REACOES.REACAO_NAO_ENCONTRADA')
            );
        }

        const novaAvaliacao = {
            ...createAtividadeReacao,
            participanteId: idParticipante,
            createdBy: idParticipante,
            updatedBy: idParticipante,
        };

        await this.atividadeReacoesRepository.save(novaAvaliacao);

        this.eventEmitter.emit('acao.participante', {
            participanteId: idParticipante,
            acaoCategoria: ParticipanteAcaoCategoriaEnum.ReagirAtividade,
            entidadeId: atividade.id,
            eventoId: atividade.eventoId,
        });

        return this.appI18n.t('mobile.REACOES.AVALIACAO_CRIADA');
    }

    async encontrarReacaoCategorias(): Promise<AtividadeReacaoCategorias[]> {
        return this.atividadeReacaoCategoriasRepository.find();
    }

}
