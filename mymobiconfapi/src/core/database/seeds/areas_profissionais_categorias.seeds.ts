import { ParticipanteAreasProfissionaisCategorias } from '../../entities/participante/participante-areas-profissionais-categorias.entity';
import { DataSource } from 'typeorm';
import { Seeder, SeederFactoryManager } from 'typeorm-extension';

export class AreasProfissionaisCategoriasSeeder implements Seeder {
  track = true;
  async run(
    dataSource: DataSource,
    factoryManager: SeederFactoryManager
  ): Promise<any> {
    const repository = dataSource.getRepository(
      ParticipanteAreasProfissionaisCategorias
    );

    const options = [
      'agropecuaria',
      'industria_alimentos',
      'industria_automotiva',
      'industria_quimica',
      'construcao_civil',
      'textil_vestuario',
      'comercio_varejo',
      'comercio_atacado',
      'transportes_logistica',
      'turismo_hospedagem',
      'ti_software',
      'internet_ecommerce',
      'telecomunicacoes',
      'fintechs',
      'adm_publica',
      'educacao',
      'saude',
      'bancos_financeiro',
      'seguros',
      'consultoria',
      'juridico',
      'publicidade_marketing',
      'comunicacao',
      'energia',
      'estudante',
      'outros',
    ];

    const optionsPromises = options.map((category) =>
      repository.create({ nome: category })
    );

    await Promise.all(
      optionsPromises.map(async (category) => await repository.save(category))
    );
  }
}
