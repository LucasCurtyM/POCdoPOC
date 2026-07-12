import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { GaleriaImagem } from '../../entities/galeria/galeria-imagem.entity';
import { CreateImagemDto } from '../../utils/create-imagem.dto';
import { Evento } from 'src/core/entities/evento/evento.entity';
import * as path from 'path';
import * as fs from 'fs/promises';
import { CryptoService } from '../crypto/crypto.service';
import { GaleriaImagemStatus } from 'src/core/entities/galeria/galeria-imagem-status.entity';
import { GaleriaImagemStatusEnum } from 'src/core/enum/galeria-imagem-status.enum';
import { GaleriaImagemDenuncia } from 'src/core/entities/galeria/galeria-imagem-denuncia.entity';
import { GaleriaImagemLike } from 'src/core/entities/galeria/galeria-imagem-like.entity';
import { S3Service } from '../aws_image/aws_image.service';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { AppI18nService } from '../../i18n/app-i18n.service';

@Injectable()
export class GaleriaService {
  constructor(
    @InjectRepository(GaleriaImagem)
    private readonly imgRepo: Repository<GaleriaImagem>,

    @InjectRepository(GaleriaImagemStatus)
    private readonly imgStatusRepo: Repository<GaleriaImagemStatus>,

    @InjectRepository(Evento) // <-- 2. INJETE O REPOSITÓRIO DO EVENTO
    private readonly eventoRepo: Repository<Evento>,

    private readonly dataSource: DataSource,

    private cryptoService: CryptoService,

    private readonly s3Service: S3Service,

    private readonly appI18n: AppI18nService
  ) {}

  private uploadsBase = path.join(process.cwd(), 'uploads');

  async criarImagem(
    arquivo: Express.Multer.File,
    dto: CreateImagemDto,
    userId: string
  ) {
    const { eventoId, tamanhoOriginal, tamanhoConvertido } = dto;
    const eCompartilhavel = dto.compartilhavel === 'true';

    if (!arquivo) {
      throw new BadRequestException(
        this.appI18n.t('core.GALERIA.IMAGEM_OBRIGATORIA')
      );
    }

    const evento = await this.eventoRepo.findOne({
      where: { id: eventoId },
      relations: ['configuracoes'],
    });

    if (!evento) {
      throw new BadRequestException(
        this.appI18n.t('core.GALERIA.EVENTO_NAO_ENCONTRADO')
      );
    }

    const requerCuradoria = evento.configuracoes?.galeriaRequerCuradoria;

    const statusAtual = await this.imgStatusRepo.findOneBy({
      nome: requerCuradoria
        ? GaleriaImagemStatusEnum.AGUARDANDO
        : GaleriaImagemStatusEnum.ATIVO,
    });

    const fileName = `${this.cryptoService.generateRandomUUIID()}${path.extname(arquivo.originalname).toLowerCase()}`;
    const key = `${process.env.AWS_IMAGE_FOLDER_PREFIX}/galeria/${eventoId}/${fileName}`;

    const s3Key = await this.s3Service.uploadImage(arquivo, key);
    const publicUrl = this.s3Service.getPublicUrl(s3Key);

    await this.imgRepo.save({
      participanteId: userId,
      url: publicUrl,
      s3Key: s3Key,
      fileName: arquivo.originalname,
      fileSize: arquivo.size,
      mimeType: arquivo.mimetype,
      createdBy: userId,
      updatedBy: userId,
      eventoId,
      tamanhoOriginal,
      tamanhoConvertido,
      aprovada: !requerCuradoria,
      statusAtual,
      compartilhavel: eCompartilhavel,
      likes: 0,
      denuncias: 0,
    });

    return this.appI18n.t('core.GALERIA.CRIADA_SUCESSO');
  }

  async removerImagemParticipante(imagemId: string, participanteId: string) {
    const imagem = await this.imgRepo.findOne({
      where: { id: imagemId },
    });

    if (!imagem) {
      throw new BadRequestException(
        this.appI18n.t('core.GALERIA.NAO_ENCONTRADA')
      );
    }

    // Verifica se o usuário logado é o autor da imagem
    if (imagem.participanteId !== participanteId) {
      throw new ForbiddenException(
        this.appI18n.t('core.GALERIA.SEM_PERMISSAO_REMOVER')
      );
    }

    // Remove a imagem do S3
    if (imagem.s3Key) {
      await this.s3Service.deleteImage(imagem.s3Key);
    }

    // Atualiza o status no banco de dados
    const statusRemovido = await this.imgStatusRepo.findOneBy({
      nome: GaleriaImagemStatusEnum.REMOVIDO,
    });

    await this.imgRepo.update(imagemId, {
      statusId: statusRemovido.id,
      updatedBy: participanteId,
      deletedAt: new Date(),
    });

    return this.appI18n.t('core.GALERIA.REMOVIDA_SUCESSO');
  }

  async listarAprovadasDoEvento(
    eventoId: string,
    participanteId: string,
    atividadeId?: string
  ) {
    const qb = this.imgRepo
      .createQueryBuilder('imagem')
      .select([
        'imagem.*',
        // CORREÇÃO AQUI: Aspas no alias "dadosAutor" para o Postgres respeitar o camelCase
        '"dadosAutor".nome AS "autorNome"',
        'status.nome AS "statusNome"',
        `EXISTS (
          SELECT 1 FROM galeria_imagem_like "like"
          WHERE "like"."imagemId" = imagem.id 
          AND "like"."participanteId" = :participanteId
        ) AS "curtidaPeloUsuario"`,
      ])
      .innerJoin(
        'participante',
        'autor',
        // Aqui autor.id é UUID e imagem.participanteId é varchar, precisa do CAST
        'autor.id = CAST(imagem."participanteId" AS UUID)'
      )
      .innerJoin(
        'participante_dados',
        'dadosAutor', // O Alias foi definido como CamelCase aqui
        // CORREÇÃO AQUI: Aspas no alias "dadosAutor" e na coluna "participanteId"
        '"dadosAutor"."participanteId" = autor.id'
      )
      .innerJoin(
        'galeria_imagem_status',
        'status',
        'status.id = CAST(imagem."statusId" AS UUID)'
      )
      .where('imagem."eventoId" = :eventoId', { eventoId })
      .andWhere('status.nome = :statusNome', { statusNome: 'ativo' })
      .andWhere('imagem.aprovada = :aprovada', { aprovada: true })
      .andWhere('imagem.deletedAt IS NULL')
      .setParameter('participanteId', participanteId)
      .orderBy('imagem.createdAt', 'DESC');

    if (atividadeId) {
      qb.andWhere('imagem.atividadeId = :atividadeId', { atividadeId });
    }

    const resultados = await qb.getRawMany();

    return resultados.map((r) => ({
      ...r,
      autorNome: r.autorNome
        ? this.cryptoService.descriptografaMaoDupla(r.autorNome)
        : null,
      curtidaPeloUsuario:
        r.curtidaPeloUsuario === true || r.curtidaPeloUsuario === 't',
      status: r.statusNome,
    }));
  }

  async getStatsPorUsuario(eventoId: string, userId: string) {
    const statsRaw = await this.imgRepo
      .createQueryBuilder('imagem')
      .select('status.nome', 'status')
      .addSelect('COUNT(imagem.id)', 'count')
      // CORREÇÃO 5: Join seguro usando CAST explicitamente para evitar erro de varchar = uuid
      .innerJoin(
        'galeria_imagem_status',
        'status',
        'status.id = CAST(imagem."statusId" AS UUID)'
      )
      .where('imagem."eventoId" = :eventoId', { eventoId })
      .andWhere('imagem."participanteId" = :userId', { userId })
      .andWhere('imagem.deletedAt IS NULL')
      .groupBy('status.nome')
      .getRawMany();

    const statsFormatado = {
      ativo: 0,
      aguardando: 0,
      reprovado: 0,
      removido: 0,
    };

    // Preenche o objeto com os valores da consulta
    for (const row of statsRaw) {
      if (row.status in statsFormatado) {
        statsFormatado[row.status] = parseInt(row.count, 10);
      }
    }

    return statsFormatado;
  }

  async aprovarOuReprovar(
    id: string,
    aprovada: boolean,
    organizadorId: string
  ) {
    const imagem = await this.imgRepo.findOne({
      where: { id },
      relations: ['statusAtual'],
    });

    if (!imagem) {
      throw new BadRequestException(
        this.appI18n.t('core.GALERIA.NAO_ENCONTRADA')
      );
    }

    let statusNome = aprovada ? 'ativo' : 'reprovado';
    const status = await this.imgStatusRepo.findOneBy({ nome: statusNome });

    if (!status) {
      throw new BadRequestException(
        this.appI18n.t('core.GALERIA.STATUS_NAO_ENCONTRADO', {
          args: { status: statusNome },
        })
      );
    }

    await this.imgRepo.update(id, {
      aprovada,
      statusId: status.id,
      updatedBy: organizadorId,
    });

    return this.imgRepo.findOne({
      where: { id },
      relations: ['statusAtual'],
    });
  }

  async removerImagem(id: string, organizador: ClienteOrganizadores) {
    const { id: organizadorId, clienteId } = organizador;

    const imagem = await this.imgRepo.findOne({
      where: { id },
      relations: ['statusAtual', 'evento'],
    });

    if (!imagem)
      throw new BadRequestException(
        this.appI18n.t('core.GALERIA.NAO_ENCONTRADA')
      );

    if (imagem.evento.clienteId !== clienteId) {
      throw new ForbiddenException(
        this.appI18n.t('core.GALERIA.SEM_PERMISSAO_REMOVER')
      );
    }

    // Remove a imagem do S3
    if (imagem.s3Key) {
      await this.s3Service.deleteImage(imagem.s3Key);
    }

    const statusRemovido = await this.imgStatusRepo.findOneBy({
      nome: GaleriaImagemStatusEnum.REMOVIDO,
    });

    await this.imgRepo.update(id, {
      statusId: statusRemovido.id,
      updatedBy: organizadorId,
      deletedAt: new Date(),
    });

    return this.appI18n.t('core.GALERIA.REMOVIDA_SUCESSO');
  }

  // --- Likes ---
  async like(imagemId: string, participanteId: string) {
    // 1. Verifica se a imagem existe, se está ativa e aprovada (USANDO RAW SQL)
    // Isso substitui o this.imgRepo.findOne que estava dando erro
    const imagens = await this.dataSource.query(
      `SELECT i.id, i.aprovada, s.nome as "statusNome"
       FROM galeria_imagem i
       INNER JOIN galeria_imagem_status s ON s.id = CAST(i."statusId" AS UUID)
       WHERE i.id = CAST($1 AS UUID)`,
      [imagemId]
    );

    const imagem = imagens[0];

    if (!imagem || imagem.statusNome !== 'ativo' || !imagem.aprovada) {
      throw new BadRequestException(
        this.appI18n.t('core.GALERIA.NAO_DISPONIVEL_LIKE')
      );
    }

    // 2. Insere o like (Ignora se já existir)
    await this.dataSource.query(
      `INSERT INTO galeria_imagem_like ("imagemId", "participanteId", "createdBy") 
       VALUES (CAST($1 AS UUID), CAST($2 AS UUID), $3) 
       ON CONFLICT DO NOTHING`,
      [imagemId, participanteId, participanteId]
    );

    // 3. Conta o total de likes
    const result = await this.dataSource.query(
      `SELECT COUNT(*) as count FROM galeria_imagem_like WHERE "imagemId" = CAST($1 AS UUID)`,
      [imagemId]
    );

    const totalLikes = parseInt(result[0].count, 10);

    // 4. Atualiza o contador na tabela principal
    await this.dataSource.query(
      `UPDATE galeria_imagem SET likes = $1 WHERE id = CAST($2 AS UUID)`,
      [totalLikes, imagemId]
    );

    return { ok: true };
  }

  async unlike(imagemId: string, participanteId: string) {
    // 1. Remove o like
    await this.dataSource.query(
      `DELETE FROM galeria_imagem_like 
       WHERE "imagemId" = CAST($1 AS UUID) AND "participanteId" = CAST($2 AS UUID)`,
      [imagemId, participanteId]
    );

    // 2. Reconta o total de likes
    const result = await this.dataSource.query(
      `SELECT COUNT(*) as count FROM galeria_imagem_like WHERE "imagemId" = CAST($1 AS UUID)`,
      [imagemId]
    );

    const totalLikes = parseInt(result[0].count, 10);

    // 3. Atualiza o contador na tabela principal (Via SQL para evitar erro no .update do TypeORM)
    await this.dataSource.query(
      `UPDATE galeria_imagem SET likes = $1 WHERE id = CAST($2 AS UUID)`,
      [totalLikes, imagemId]
    );

    return { ok: true };
  }

  // --- Denúncias ---
  async denunciar(imagemId: string, participanteId: string, mensagem?: string) {
    // 1. Verificação manual (Raw SQL)
    const imagens = await this.dataSource.query(
      `SELECT i.id, s.nome as "statusNome"
       FROM galeria_imagem i
       INNER JOIN galeria_imagem_status s ON s.id = CAST(i."statusId" AS UUID)
       WHERE i.id = CAST($1 AS UUID)`,
      [imagemId]
    );

    const imagem = imagens[0];

    if (!imagem || imagem.statusNome !== 'ativo') {
      throw new BadRequestException(
        this.appI18n.t('core.GALERIA.NAO_DISPONIVEL_DENUNCIA')
      );
    }

    // 2. Insere a denúncia
    await this.dataSource.query(
      `INSERT INTO galeria_imagem_denuncia ("imagemId", "participanteId", "mensagem", "createdBy") 
       VALUES (CAST($1 AS UUID), CAST($2 AS UUID), $3, $4) 
       ON CONFLICT DO NOTHING`,
      [imagemId, participanteId, mensagem || '', participanteId]
    );

    // 3. Conta o total de denúncias
    const result = await this.dataSource.query(
      `SELECT COUNT(*) as count FROM galeria_imagem_denuncia WHERE "imagemId" = CAST($1 AS UUID)`,
      [imagemId]
    );

    const totalDenuncias = parseInt(result[0].count, 10);

    // 4. Atualiza o contador
    await this.dataSource.query(
      `UPDATE galeria_imagem SET denuncias = $1 WHERE id = CAST($2 AS UUID)`,
      [totalDenuncias, imagemId]
    );

    return { ok: true };
  }

  async listarTodasImagensDoEvento(eventoId: string) {
    try {
      // Usamos getRawAndEntities para pegar tanto a estrutura da Entidade
      // quanto campos soltos de outras tabelas (o nome do autor)
      const { entities, raw } = await this.imgRepo
        .createQueryBuilder('galeria_imagem')
        // 1. Join do Status (Mantemos o MapOne para ele popular o objeto statusAtual)
        .leftJoinAndMapOne(
          'galeria_imagem.statusAtual',
          GaleriaImagemStatus,
          'status',
          'status.id = CAST(galeria_imagem."statusId" AS UUID)'
        )
        // 2. Join dos Dados do Participante (Para pegar o nome)
        // Usamos leftJoin simples pois não queremos mapear para dentro da entidade,
        // apenas queremos o dado disponível no 'raw'
        .leftJoin(
          'participante_dados',
          'dadosAutor',
          '"dadosAutor"."participanteId" = CAST(galeria_imagem."participanteId" AS UUID)'
        )
        // 3. Selecionamos explicitamente o nome criptografado
        .addSelect('dadosAutor.nome', 'nome_autor_cripto')

        .where('galeria_imagem.eventoId = CAST(:eventoId AS UUID)', {
          eventoId,
        })
        .andWhere('galeria_imagem.deletedAt IS NULL')
        .andWhere('status.nome != :status', { status: 'removido' })
        .orderBy('galeria_imagem.createdAt', 'DESC')
        .getRawAndEntities();

      // Agora mesclamos a entidade com o nome descriptografado
      return entities.map((entity, index) => {
        // O TypeORM garante que o index do 'raw' bate com o index das 'entities'
        const rawResult = raw[index];
        // Dependendo do driver, o alias pode vir com prefixo ou direto, verificamos ambos
        const nomeCripto =
          rawResult.nome_autor_cripto || rawResult['nome_autor_cripto'];

        return {
          ...entity,
          autorNome: nomeCripto
            ? this.cryptoService.descriptografaMaoDupla(nomeCripto)
            : 'Desconhecido',
        };
      });
    } catch (error) {
      console.error('Erro ao buscar imagens:', error);
      throw new BadRequestException(
        this.appI18n.t('core.GALERIA.ERRO_BUSCAR_IMAGENS')
      );
    }
  }

  async listarDenunciasDaImagem(imagemId: string) {
    const denuncias = await this.dataSource
      .createQueryBuilder(GaleriaImagemDenuncia, 'denuncia')
      .select([
        'denuncia.imagemId',
        'denuncia.participanteId',
        'denuncia.mensagem',
        'denuncia.createdAt',
        'dados.nome as autorNome',
      ])
      .leftJoin('denuncia.participante', 'participante')
      .leftJoin('participante.dados', 'dados')
      .where('denuncia.imagemId = :imagemId', { imagemId })
      .orderBy('denuncia.createdAt', 'DESC')
      .getRawMany();

    // Descriptografa os nomes dos autores
    return denuncias.map((denuncia) => ({
      ...denuncia,
      autorNome: denuncia.autorNome
        ? this.cryptoService.descriptografaMaoDupla(denuncia.autorNome)
        : null,
    }));
  }
}
