import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { AtividadeService } from '../../atividade/atividade.service';
import { CriarAtividadeDto } from '../../atividade/dto/criar-atividade.dto';
import { ClienteOrganizadores } from '../../../core/entities/cliente/cliente-organizadores.entity';

@Injectable()
export class BulkActivitiesService {
  private readonly logger = new Logger(BulkActivitiesService.name);

  constructor(private readonly atividadeService: AtividadeService) {}

  async createBulk(
    activities: CriarAtividadeDto[],
    organizador: ClienteOrganizadores
  ) {
    this.logger.log(
      `Iniciando criação em lote de ${activities.length} atividades.`
    );

    const atividadesCriadas = [];
    const atividadesComErro = [];

    for (const atividadeDto of activities) {
      try {
        await this.atividadeService.createAtividade(atividadeDto, organizador);
        atividadesCriadas.push(atividadeDto.nome);
        this.logger.log(`Atividade "${atividadeDto.nome}" criada com sucesso.`);
      } catch (error) {
        atividadesComErro.push({
          nome: atividadeDto.nome,
          erro: error.message || 'Erro desconhecido',
        });
        this.logger.error(
          `Falha ao criar atividade "${atividadeDto.nome}": ${error.message}`
        );
      }
    }

    if (atividadesComErro.length > 0) {
      throw new BadRequestException({
        message: 'Algumas atividades não puderam ser criadas.',
        statusCode: 400,
        sucessos: atividadesCriadas,
        falhas: atividadesComErro,
      });
    }

    this.logger.log('Todas as atividades foram criadas com sucesso.');
    return {
      message: `${atividadesCriadas.length} atividades foram criadas com sucesso.`,
    };
  }
}
