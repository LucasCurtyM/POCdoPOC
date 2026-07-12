import { GaleriaImagemStatus } from '../../entities/galeria/galeria-imagem-status.entity';
import { DataSource } from 'typeorm';
import { Seeder, SeederFactoryManager } from 'typeorm-extension';

export class GaleriaImagemStatusSeeder implements Seeder {
  track = true;
  async run(
    dataSource: DataSource,
    factoryManager: SeederFactoryManager
  ): Promise<any> {
    const repository = dataSource.getRepository(GaleriaImagemStatus);

    const options = ['ativo', 'aguardando', 'reprovado', 'removido'];

    const optionsPromises = options.map((category) =>
      repository.create({ nome: category })
    );

    await Promise.all(
      optionsPromises.map(async (category) => await repository.save(category))
    );
  }
}
