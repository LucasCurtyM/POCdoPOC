import { BadRequestException, Injectable } from '@nestjs/common';
import { AppI18nService } from '../../core/i18n/app-i18n.service';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { CriarParticipanteDTO } from './dto/criar-participante.dto';
import { plainToInstance } from 'class-transformer';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Participante } from '../../core/entities/participante/participante.entity';
import { ParticipanteDados } from '../../core/entities/participante/participante-dados.entity';
import { EditarParticipanteDadosDTO } from '../conexoes/dto/editar-participante-dados.dto';
import { CryptoService } from 'src/core/modules/crypto/crypto.service';
import { CompletarPerfilDTO } from '../conexoes/dto/completar-perfil.dto';
import { ParticipanteAvatar } from 'src/core/entities/participante/participante-avatar.entity';
import * as fs from 'fs';
import * as path from 'path';
import { SalvarTokenFCM } from './dto/salvar-token-fcm.dto';
import { ParticipanteFCMToken } from 'src/core/entities/participante/participante-fcm-token.entity';
import { ParticipanteAreasProfissionaisCategorias } from 'src/core/entities/participante/participante-areas-profissionais-categorias.entity';
import { ParticipanteEscolaridadeCategorias } from 'src/core/entities/participante/participante-escolaridade-categorias.entity';
import { State, City } from 'country-state-city';
import { FindStatesDTO } from './dto/find-states.dto';
import { FindCitiesDTO } from './dto/find-cities.dto';

@Injectable()
export class ParticipanteService {
  constructor(
    @InjectRepository(Participante)
    private readonly participanteRepository: Repository<Participante>,
    @InjectRepository(ParticipanteAreasProfissionaisCategorias)
    private readonly participanteAreasProfissionaisRepository: Repository<ParticipanteAreasProfissionaisCategorias>,
    @InjectRepository(ParticipanteEscolaridadeCategorias)
    private readonly participanteEscolaridadeRepository: Repository<ParticipanteEscolaridadeCategorias>,

    @InjectRepository(ParticipanteDados)
    private readonly participanteDadosRepository: Repository<ParticipanteDados>,
    @InjectRepository(ParticipanteAvatar)
    private readonly participanteAvatarRepository: Repository<ParticipanteAvatar>,
    @InjectRepository(ParticipanteFCMToken)
    private readonly participanteFCMRepository: Repository<ParticipanteFCMToken>,
    private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
    private cryptoService: CryptoService,
    private readonly appI18n: AppI18nService
  ) { }
  async create(
    criarParticipanteDto: CriarParticipanteDTO
  ): Promise<Participante> {
    const contextRunner = this.dataSource.createQueryRunner();
    await contextRunner.startTransaction();
    try {
      const participante = new Participante();
      participante.createdBy = participante.updatedBy =
        process.env.SYSTEM_UUIID;

      const participanteCriado = await contextRunner.manager.save(
        Participante,
        participante
      );

      participanteCriado.dados = await contextRunner.manager.save(
        ParticipanteDados,
        {
          participanteId: participanteCriado.id,
          createdBy: process.env.SYSTEM_UUIID,
          updatedBy: process.env.SYSTEM_UUIID,
          ...criarParticipanteDto,
        }
      );

      await contextRunner.commitTransaction();

      return plainToInstance(Participante, participante);
    } catch (error) {
      await contextRunner.rollbackTransaction();
      throw error;
    } finally {
      await contextRunner.release();
    }
  }

  async adicionarAvatar(
    participante: Participante,
    arquivo: Express.Multer.File
  ) {
    const avatarAnterior = await this.participanteAvatarRepository.findOne({
      where: { participanteId: participante.id },
    });

    if (avatarAnterior) {
      const filepath = path.join(
        __dirname,
        '..',
        '..',
        '..',
        'uploads/',
        avatarAnterior.url
      );

      fs.unlink(filepath, (err) => {
        if (err) {
          console.error(`Erro ao deletar o arquivo: ${err.message}`);
        } else {
          console.log(`Arquivo ${avatarAnterior.url} deletado com sucesso.`);
        }
      });

      await this.participanteAvatarRepository.delete(avatarAnterior.id);
    }

    const avatar = await this.participanteAvatarRepository.save({
      url: `participante/${arquivo.originalname}`,
      content: arquivo.buffer,
      createdBy: participante.id,
      updatedBy: participante.id,
      participanteId: participante.id,
      tipo: arquivo.originalname.split('.')[1],
    });

    const filepath = path.join(
      __dirname,
      '..',
      '..',
      '..',
      'uploads/',
      avatar.url
    );

    fs.writeFile(filepath, arquivo.buffer, (err) => {
      if (err) {
        console.error(`Erro ao criar arquivo: ${err.message}.`);
      } else {
        console.log(`Arquivo ${avatar.url} criado com sucesso.`);
      }
    });

    return this.appI18n.t('mobile.PARTICIPANTE.AVATAR_ATUALIZADO');
  }

  async removeAvatar(participante: Participante) {
    const avatarAnterior = await this.participanteAvatarRepository.findOne({
      where: { participanteId: participante.id },
    });

    if (avatarAnterior) {
      const filepath = path.join(
        __dirname,
        '..',
        '..',
        '..',
        'uploads/',
        avatarAnterior.url
      );

      fs.unlink(filepath, (err) => {
        if (err) {
          console.error(`Erro ao deletar o arquivo: ${err.message}`);
        } else {
          console.log(`Arquivo ${avatarAnterior.url} deletado com sucesso.`);
        }
      });

      await this.participanteAvatarRepository.remove(avatarAnterior);

      return this.appI18n.t('mobile.PARTICIPANTE.AVATAR_REMOVIDO');
    }

    return this.appI18n.t('mobile.PARTICIPANTE.SEM_AVATAR');
  }

  async findByEmail(email: string) {
    return this.participanteRepository
      .createQueryBuilder('participante')
      .leftJoinAndSelect('participante.dados', 'participante_dados')
      .leftJoinAndSelect(
        'participante_dados.setor',
        'participante_areas_profissionais_categorias'
      )
      .leftJoinAndSelect(
        'participante_dados.escolaridade',
        'participante_escolaridade_categorias'
      )
      .where('participante_dados.email = :email', { email: email })
      .andWhere('participante.deletedAt IS NULL')
      .getOne();
  }

  async findById(id: string) {
    return this.participanteRepository
      .createQueryBuilder('participante')
      .leftJoinAndSelect('participante.dados', 'participante_dados')
      .leftJoinAndSelect(
        'participante_dados.setor',
        'participante_areas_profissionais_categorias'
      )
      .leftJoinAndSelect(
        'participante_dados.escolaridade',
        'participante_escolaridade_categorias'
      )
      .where('participante.id = :id', { id })
      .andWhere('participante.deletedAt IS NULL')
      .getOne();
  }

  async atualizarPerfilParticipante(
    body: EditarParticipanteDadosDTO,
    participante: Participante
  ) {
    const [setorCategoria, escolaridadeCategoria] = await Promise.all([
      this.participanteAreasProfissionaisRepository.findOneBy({
        nome: body.setor,
      }),
      this.participanteEscolaridadeRepository.findOneBy({
        nome: body.escolaridade,
      }),
    ]);

    if (!setorCategoria || !escolaridadeCategoria) {
      throw new BadRequestException(
        this.appI18n.t('mobile.PARTICIPANTE.CATEGORIA_NAO_ENCONTRADA')
      );
    }

    const novosDados = {
      ...participante.dados,
      nome: this.cryptoService.criptografaMaoDupla(body.nome),
      telefone: this.cryptoService.criptografaMaoDupla(body.telefone),
      estado: this.cryptoService.criptografaMaoDupla(body.estado),
      cidade: this.cryptoService.criptografaMaoDupla(body.cidade),
      escolaridadeId: escolaridadeCategoria.id,
      escolaridade: escolaridadeCategoria,
      setorId: setorCategoria.id,
      setor: setorCategoria,
      linkedin: body.linkedin
        ? this.cryptoService.criptografaMaoDupla(body.linkedin)
        : null,
      instagram: body.instagram
        ? this.cryptoService.criptografaMaoDupla(body.instagram)
        : null,
      lattes: body.lattes
        ? this.cryptoService.criptografaMaoDupla(body.lattes)
        : null,
    };

    const dadosAtualizados =
      await this.participanteDadosRepository.save(novosDados);

    this.eventEmitter.emit('acao.participante-perfil', {
      participante: { ...participante, dados: dadosAtualizados },
    });

    return this.appI18n.t('mobile.PARTICIPANTE.PERFIL_ATUALIZADO');
  }

  async completarPerfilParticipante(
    body: CompletarPerfilDTO,
    participante: Participante
  ) {
    const [setorCategoria, escolaridadeCategoria] = await Promise.all([
      this.participanteAreasProfissionaisRepository.findOneBy({
        nome: body.setor,
      }),
      this.participanteEscolaridadeRepository.findOneBy({
        nome: body.escolaridade,
      }),
    ]);

    if (!setorCategoria || !escolaridadeCategoria) {
      throw new BadRequestException(
        this.appI18n.t('mobile.PARTICIPANTE.CATEGORIA_NAO_ENCONTRADA')
      );
    }

    const novosDados = {
      ...participante.dados,
      nome: this.cryptoService.criptografaMaoDupla(body.nome),
      telefone: this.cryptoService.criptografaMaoDupla(body.telefone),
      estado: this.cryptoService.criptografaMaoDupla(body.estado),
      cidade: this.cryptoService.criptografaMaoDupla(body.cidade),
      pais: this.cryptoService.criptografaMaoDupla(body.pais),
      escolaridadeId: escolaridadeCategoria.id,
      escolaridade: escolaridadeCategoria,
      setorId: setorCategoria.id,
      setor: setorCategoria,
      linkedin: body.linkedin
        ? this.cryptoService.criptografaMaoDupla(body.linkedin)
        : null,
      instagram: body.instagram
        ? this.cryptoService.criptografaMaoDupla(body.instagram)
        : null,
      lattes: body.lattes
        ? this.cryptoService.criptografaMaoDupla(body.lattes)
        : null,
      linkCurriculo: body.linkCurriculo
        ? this.cryptoService.criptografaMaoDupla(body.linkCurriculo)
        : null,
    };

    const dadosAtualizados =
      await this.participanteDadosRepository.save(novosDados);

    this.eventEmitter.emit('acao.participante-perfil', {
      participante: { ...participante, dados: dadosAtualizados },
    });

    return this.appI18n.t('mobile.PARTICIPANTE.PERFIL_COMPLETO_ATUALIZADO');
  }

  async obtemPerfilParticipante(participante: Participante) {
    const participanteDescriptografado = {
      ...participante,
      dados: {
        nome: this.cryptoService.descriptografaMaoDupla(
          participante.dados.nome
        ),
        telefone: participante.dados.telefone
          ? this.cryptoService.descriptografaMaoDupla(
            participante.dados.telefone
          )
          : null,
        estado: participante.dados.estado
          ? this.cryptoService.descriptografaMaoDupla(participante.dados.estado)
          : null,
        cidade: participante.dados.cidade
          ? this.cryptoService.descriptografaMaoDupla(participante.dados.cidade)
          : null,
        linkedin: participante.dados.linkedin
          ? this.cryptoService.descriptografaMaoDupla(
            participante.dados.linkedin
          )
          : null,
        instagram: participante.dados.instagram
          ? this.cryptoService.descriptografaMaoDupla(
            participante.dados.instagram
          )
          : null,
        lattes: participante.dados.lattes
          ? this.cryptoService.descriptografaMaoDupla(participante.dados.lattes)
          : null,
        linkCurriculo: participante.dados.linkCurriculo
          ? this.cryptoService.descriptografaMaoDupla(
            participante.dados.linkCurriculo
          )
          : null,
        pais: participante.dados.pais
          ? this.cryptoService.descriptografaMaoDupla(participante.dados.pais)
          : null,
        setor: participante.dados.setor ?? null,
        escolaridade: participante.dados.escolaridade ?? null,
      },
    };
    return plainToInstance(Participante, participanteDescriptografado);
  }

  async saveFCMToken(
    participante: Participante,
    salvarTokenFCM: SalvarTokenFCM
  ): Promise<string> {
    const { token } = salvarTokenFCM;

    const fcmToken = await this.participanteFCMRepository.findOneBy({
      participanteId: participante.id,
    });

    if (!fcmToken) {
      await this.participanteFCMRepository.save({
        token,
        participanteId: participante.id,
      });
      return this.appI18n.t('mobile.PARTICIPANTE.TOKEN_CADASTRADO');
    }

    if (fcmToken.token === token) {
      return this.appI18n.t('mobile.PARTICIPANTE.TOKEN_JA_ATUALIZADO');
    }

    fcmToken.token = token;
    await this.participanteFCMRepository.save(fcmToken);

    return this.appI18n.t('mobile.PARTICIPANTE.TOKEN_ATUALIZADO');
  }

  async buscarEstadosPorPais(countryCode: string): Promise<FindStatesDTO[]> {
    const states = State.getStatesOfCountry(countryCode);
    if (states.length === 0) {
      return [
        {
          isoCode: 'NOT_APPLICABLE',
          name: this.appI18n.t('mobile.PARTICIPANTE.NAO_APLICAVEL'),
        },
      ];
    }
    return states.map((state) => ({
      isoCode: state.isoCode,
      name: state.name,
    }));
  }

  async buscarCidadesPorEstado(
    countryCode: string,
    stateCode: string
  ): Promise<FindCitiesDTO[]> {
    if (stateCode === 'NOT_APPLICABLE') {
      return [
        {
          name: this.appI18n.t('mobile.PARTICIPANTE.NAO_APLICAVEL'),
        },
      ];
    }
    const cities = City.getCitiesOfState(countryCode, stateCode);
    if (cities.length === 0) {
      return [
        {
          name: this.appI18n.t('mobile.PARTICIPANTE.NAO_APLICAVEL'),
        },
      ];
    }
    return cities.map((city) => ({
      name: city.name,
    }));
  }
}
