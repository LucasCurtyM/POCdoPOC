import { ParticipanteConexoesStatus } from '../../entities/participante/participante-conexoes-status.entity';
import { DataSource } from 'typeorm';
import { Seeder, SeederFactoryManager } from 'typeorm-extension';

export class ParticipanteConexoesStatusSeeder implements Seeder {
  track = true;
  async run(
    dataSource: DataSource,
    factoryManager: SeederFactoryManager
  ): Promise<any> {
    const repository = dataSource.getRepository(ParticipanteConexoesStatus);

    const options = ['pendente', 'aceito', 'recusado', 'removido'];

    const optionsPromises = options.map((category) =>
      repository.create({ nome: category })
    );

    await Promise.all(
      optionsPromises.map(async (category) => await repository.save(category))
    );
  }
}
