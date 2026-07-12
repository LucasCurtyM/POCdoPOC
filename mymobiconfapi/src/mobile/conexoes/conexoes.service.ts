import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ParticipanteConexoesStatus } from 'src/core/entities/participante/participante-conexoes-status.entity';
import { ParticipanteConexoes } from 'src/core/entities/participante/participante-conexoes.entity';
import { ParticipanteDados } from 'src/core/entities/participante/participante-dados.entity';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { Repository } from 'typeorm';
import { EnviarSolicitacaoConexaoDTO } from './dto/enviar-solicitatao-conexao.dto';
import { ParticipanteConexoesStatusEnum } from 'src/core/enum/participante-conexoes-status.enum';
import { ResponderSolicitacaoConexaoDTO } from './dto/responder-solicitacao-conexao.dto';
import { Participante } from 'src/core/entities/participante/participante.entity';
import { plainToInstance } from 'class-transformer';
import { ParticipanteService } from '../participante/participante.service';
import { AppI18nService } from '../../core/i18n/app-i18n.service';

@Injectable()
export class ConexoesService {
    constructor(
        @InjectRepository(Participante)
        private readonly participanteRepository: Repository<Participante>,
        @InjectRepository(ParticipanteConexoes)
        private readonly participanteConexoesRepository: Repository<ParticipanteConexoes>,
        @InjectRepository(ParticipanteConexoesStatus)
        private readonly participanteConexoesStatusRepository: Repository<ParticipanteConexoesStatus>,
        private readonly partitipanteService: ParticipanteService,
        private cryptoService: CryptoService,
        private readonly appI18n: AppI18nService
    ) { }

    async enviarSolicitacaoConexao(
        remetente: Participante,
        enviarSolicitacaoConexaoDTO: EnviarSolicitacaoConexaoDTO
    ): Promise<string> {
        const { email } = enviarSolicitacaoConexaoDTO;

        const destinatario = await this.participanteRepository.findOneBy({
            dados: { email: this.cryptoService.criptografaMaoDupla(email) },
        });

        if (!destinatario) {
            throw new BadRequestException(
                this.appI18n.t('mobile.CONEXOES.PARTICIPANTE_NAO_EXISTE')
            );
        }

        if (destinatario.id === remetente.id) {
            throw new BadRequestException(
                this.appI18n.t('mobile.CONEXOES.PROPRIO_EMAIL')
            );
        }

        const conexaoRecebidaExistente =
            await this.participanteConexoesRepository.findOne({
                where: {
                    remetenteId: destinatario.id,
                    destinatarioId: remetente.id,
                },
                relations: ['status'],
            });

        if (conexaoRecebidaExistente) {
            return this.lidaConexaoRecebidaExistente(remetente.id, conexaoRecebidaExistente);
        }

        const conexaoEnviadaExistente =
            await this.participanteConexoesRepository.findOne({
                where: {
                    remetenteId: remetente.id,
                    destinatarioId: destinatario.id,
                },
                relations: ['status'],
            });

        if (conexaoEnviadaExistente) {
            return this.lidaConexaoEnviadaExistente(conexaoEnviadaExistente);
        }

        const statusPendente =
            await this.participanteConexoesStatusRepository.findOneBy({
                nome: ParticipanteConexoesStatusEnum.PENDENTE,
            });

        await this.participanteConexoesRepository.save({
            remetenteId: remetente.id,
            destinatarioId: destinatario.id,
            statusId: statusPendente.id,
            createdBy: remetente.id,
            updatedBy: remetente.id,
        });

        return this.appI18n.t('mobile.CONEXOES.SOLICITACAO_ENVIADA_SUCESSO');
    }

    async lidaConexaoEnviadaExistente(
        conexaoRecebidaExistente: ParticipanteConexoes
    ) {
        if (
            conexaoRecebidaExistente.status.nome ===
            ParticipanteConexoesStatusEnum.ACEITO
        ) {
            throw new BadRequestException(
                this.appI18n.t('mobile.CONEXOES.JA_EH_CONTATO')
            );
        }

        if (
            conexaoRecebidaExistente.status.nome ===
            ParticipanteConexoesStatusEnum.PENDENTE
        ) {
            throw new BadRequestException(
                this.appI18n.t('mobile.CONEXOES.JA_ENVIOU_SOLICITACAO')
            );
        }

        const statusPendente =
            await this.participanteConexoesStatusRepository.findOneBy({
                nome: ParticipanteConexoesStatusEnum.PENDENTE,
            });

        conexaoRecebidaExistente.statusId = statusPendente.id;
        conexaoRecebidaExistente.updatedBy = conexaoRecebidaExistente.remetenteId;
        conexaoRecebidaExistente.status = statusPendente;
        await this.participanteConexoesRepository.save(conexaoRecebidaExistente);
        return this.appI18n.t('mobile.CONEXOES.SOLICITACAO_ENVIADA_SUCESSO');
    }

    async lidaConexaoRecebidaExistente(
        autorSolicitacaoId: string,
        conexaoRecebidaExistente: ParticipanteConexoes
    ) {
        if (
            conexaoRecebidaExistente.status.nome ===
            ParticipanteConexoesStatusEnum.ACEITO
        ) {
            throw new BadRequestException(
                this.appI18n.t('mobile.CONEXOES.JA_EH_CONTATO')
            );
        }

        if (
            conexaoRecebidaExistente.status.nome ===
            ParticipanteConexoesStatusEnum.PENDENTE
        ) {
            //Aceita a solicitação automaticamente
            const statusAceito =
                await this.participanteConexoesStatusRepository.findOneBy({
                    nome: ParticipanteConexoesStatusEnum.ACEITO,
                });
            conexaoRecebidaExistente.statusId = statusAceito.id;
            conexaoRecebidaExistente.status = statusAceito;
            conexaoRecebidaExistente.updatedBy =
                conexaoRecebidaExistente.destinatarioId;
            await this.participanteConexoesRepository.save(conexaoRecebidaExistente);
            return this.appI18n.t('mobile.CONEXOES.SOLICITACAO_ACEITA');
        }

        const statusPendente =
            await this.participanteConexoesStatusRepository.findOneBy({
                nome: ParticipanteConexoesStatusEnum.PENDENTE,
            });

        if (autorSolicitacaoId != conexaoRecebidaExistente.remetenteId) {
            conexaoRecebidaExistente.destinatarioId = conexaoRecebidaExistente.remetenteId;
            conexaoRecebidaExistente.remetenteId = autorSolicitacaoId;
        }

        conexaoRecebidaExistente.statusId = statusPendente.id;
        conexaoRecebidaExistente.status = statusPendente;
        conexaoRecebidaExistente.updatedBy =
            autorSolicitacaoId;
        await this.participanteConexoesRepository.save(conexaoRecebidaExistente);
        return this.appI18n.t('mobile.CONEXOES.SOLICITACAO_ENVIADA_SUCESSO');
    }

    async responderSolicitacaoConexao(
        remetente: Participante,
        responderSolicitacaoConexao: ResponderSolicitacaoConexaoDTO
    ): Promise<string> {
        const [solicitacao, status] = await Promise.all([
            this.participanteConexoesRepository.findOneBy({
                id: responderSolicitacaoConexao.id,
            }),
            this.participanteConexoesStatusRepository.findOneBy({
                nome: responderSolicitacaoConexao.status,
            }),
        ]);

        if (!solicitacao || !status) {
            throw new BadRequestException(
                this.appI18n.t('mobile.CONEXOES.SOLICITACAO_OU_STATUS_INVALIDO')
            );
        }

        await this.participanteConexoesRepository.save({
            ...solicitacao,
            statusId: status.id,
            status: status,
            updatedBy: remetente.id,
        });

        return this.appI18n.t('mobile.CONEXOES.SOLICITACAO_ATUALIZADA');
    }

    async getConexoes(participante: Participante): Promise<{
        participanteDados: ParticipanteDados
        solicitacoesEnviadas: ParticipanteConexoes[];
        solicitacoesRecebidas: ParticipanteConexoes[];
        conexoes: ParticipanteConexoes[];
    }> {
        const participanteDadosDescriptografado = await this.partitipanteService.obtemPerfilParticipante(participante);

        const [conexoesEnviadas, conexoesRecebidas] = await Promise.all([
            this.participanteConexoesRepository.find({
                where: { remetenteId: participante.id },
                relations: ['status', 'destinatario', 'destinatario.dados'],
            }),
            this.participanteConexoesRepository.find({
                where: { destinatarioId: participante.id },
                relations: ['status', 'remetente', 'remetente.dados'],
            }),
        ]);

        const conexoesEnviadasDescriptografadas = conexoesEnviadas.map(
            (conexao) => {
                return {
                    ...conexao,
                    destinatario: {
                        ...conexao.destinatario,
                        dados: {
                            nome: this.cryptoService.descriptografaMaoDupla(
                                conexao.destinatario.dados.nome
                            ),
                            email: this.cryptoService.descriptografaMaoDupla(
                                conexao.destinatario.dados.email
                            ),
                            linkedin: conexao.destinatario.dados.linkedin
                                ? this.cryptoService.descriptografaMaoDupla(
                                    conexao.destinatario.dados.linkedin
                                )
                                : undefined,
                            instagram: conexao.destinatario.dados.instagram
                                ? this.cryptoService.descriptografaMaoDupla(
                                    conexao.destinatario.dados.instagram
                                )
                                : undefined,
                            lattes: conexao.destinatario.dados.lattes
                                ? this.cryptoService.descriptografaMaoDupla(
                                    conexao.destinatario.dados.lattes
                                )
                                : undefined,
                            telefone: conexao.destinatario.dados.telefone
                                ? this.cryptoService.descriptografaMaoDupla(
                                    conexao.destinatario.dados.telefone
                                )
                                : undefined,
                        },
                    },
                };
            }
        );

        const conexoesRecebidasDescriptografadas = conexoesRecebidas.map(
            (conexao) => {
                return {
                    ...conexao,
                    remetente: {
                        ...conexao.remetente,
                        dados: {
                            nome: this.cryptoService.descriptografaMaoDupla(
                                conexao.remetente.dados.nome
                            ),
                            email: this.cryptoService.descriptografaMaoDupla(
                                conexao.remetente.dados.email
                            ),
                            linkedin: conexao.remetente.dados.linkedin
                                ? this.cryptoService.descriptografaMaoDupla(
                                    conexao.remetente.dados.linkedin
                                )
                                : undefined,
                            instagram: conexao.remetente.dados.instagram
                                ? this.cryptoService.descriptografaMaoDupla(
                                    conexao.remetente.dados.instagram
                                )
                                : undefined,
                            lattes: conexao.remetente.dados.lattes
                                ? this.cryptoService.descriptografaMaoDupla(
                                    conexao.remetente.dados.lattes
                                )
                                : undefined,
                            telefone: conexao.remetente.dados.telefone
                                ? this.cryptoService.descriptografaMaoDupla(
                                    conexao.remetente.dados.telefone
                                )
                                : undefined,
                        },
                    },
                };
            }
        );

        const solicitacoesEnviadasPendentes =
            conexoesEnviadasDescriptografadas.filter(
                (conexao) =>
                    conexao.status.nome === ParticipanteConexoesStatusEnum.PENDENTE
            );
        const solicitacoesRecebidasPendentes =
            conexoesRecebidasDescriptografadas.filter(
                (conexao) =>
                    conexao.status.nome === ParticipanteConexoesStatusEnum.PENDENTE
            );
        const conexoesAceitas = [
            ...conexoesEnviadasDescriptografadas,
            ...conexoesRecebidasDescriptografadas,
        ].filter(
            (conexao) => conexao.status.nome === ParticipanteConexoesStatusEnum.ACEITO
        );


        return {
            participanteDados: {
                ...participanteDadosDescriptografado.dados,
                email: this.cryptoService.descriptografaMaoDupla(participante.dados.email),
                estado: undefined,
                cidade: undefined,
                setor: undefined,
                escolaridade: undefined
            } as ParticipanteDados,
            solicitacoesEnviadas: plainToInstance(
                ParticipanteConexoes,
                solicitacoesEnviadasPendentes
            ),
            solicitacoesRecebidas: plainToInstance(
                ParticipanteConexoes,
                solicitacoesRecebidasPendentes
            ),
            conexoes: plainToInstance(ParticipanteConexoes, conexoesAceitas),
        };
    }
}
