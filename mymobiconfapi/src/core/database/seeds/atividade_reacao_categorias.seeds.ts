import { AtividadeReacaoCategorias } from '../../entities/atividade/atividade-reacao-categorias.entity';
import { DataSource } from 'typeorm';
import { Seeder, SeederFactoryManager } from 'typeorm-extension';

export class AtividadeReacaoCategoriasSeeder implements Seeder {
  track = true;
  async run(
    dataSource: DataSource,
    factoryManager: SeederFactoryManager
  ): Promise<any> {
    const atividadeReacaoCategoriasRepository = dataSource.getRepository(
      AtividadeReacaoCategorias
    );

    const options = [
      'gostar',
      'conforto_sonoro_positivo',
      'conforto_sonoro_negativo',
      'conforto_termico_positivo',
      'conforto_termico_negativo',
    ];

    const types = options.map((type) =>
      atividadeReacaoCategoriasRepository.create({ nome: type })
    );

    await Promise.all(
      types.map(
        async (type) => await atividadeReacaoCategoriasRepository.save(type)
      )
    );
  }
}
