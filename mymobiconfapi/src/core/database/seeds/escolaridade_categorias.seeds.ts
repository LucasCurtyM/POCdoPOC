import { ParticipanteEscolaridadeCategorias } from '../../entities/participante/participante-escolaridade-categorias.entity';
import { DataSource } from 'typeorm';
import { Seeder, SeederFactoryManager } from 'typeorm-extension';

export class EscolaridadeCategoriasSeeder implements Seeder {
  track = true;
  async run(
    dataSource: DataSource,
    factoryManager: SeederFactoryManager
  ): Promise<any> {
    const repository = dataSource.getRepository(
      ParticipanteEscolaridadeCategorias
    );

    const options = [
      'nao_alfabetizado',
      'ensino_fundamental_incompleto',
      'ensino_fundamental_completo',
      'ensino_medio_incompleto',
      'ensino_medio_completo',
      'superior_incompleto',
      'superior_completo',
      'pos_graduacao',
      'mestrado',
      'doutorado',
    ];

    const optionsPromises = options.map((category) =>
      repository.create({ nome: category })
    );

    await Promise.all(
      optionsPromises.map(async (category) => await repository.save(category))
    );
  }
}
