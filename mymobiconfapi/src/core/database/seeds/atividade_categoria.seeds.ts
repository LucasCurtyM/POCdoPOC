import { AtividadeCategorias } from '../../entities/atividade/atividade-categorias.entity';
import { DataSource } from 'typeorm';
import { Seeder, SeederFactoryManager } from 'typeorm-extension';

export class AtividadeCategoriaSeeder implements Seeder {
  track = true;
  async run(
    dataSource: DataSource,
    factoryManager: SeederFactoryManager
  ): Promise<any> {
    const atividadeCategoriaRepository =
      dataSource.getRepository(AtividadeCategorias);

    const options = [
      'maratona_de_programacao',
      'palestra',
      'sessao_tecnica',
      'aula',
      'mesa_redonda',
      'experimento',
      'outros',
      'apresentacao_de_paineis',
      'eventos_internos',
      'visita_tecnica',
    ];

    const categories = options.map((category) =>
      atividadeCategoriaRepository.create({ nome: category })
    );

    await Promise.all(
      categories.map(
        async (category) => await atividadeCategoriaRepository.save(category)
      )
    );
  }
}
