import { MissaoCategoria } from '../../entities/gamificacao/missao-categoria.entity';
import { DataSource } from 'typeorm';
import { Seeder, SeederFactoryManager } from 'typeorm-extension';

export class MissaoCategoriaSeeder implements Seeder {
  track = true;
  async run(
    dataSource: DataSource,
    factoryManager: SeederFactoryManager
  ): Promise<any> {
    const missaoCategoriasRepository =
      dataSource.getRepository(MissaoCategoria);

    const options = [
      'responder_questionario',
      'comentar_atividade',
      'comentar_evento',
      'reagir_atividade',
      'adicionar_a_agenda',
      'checkin_atividade',
      'like_comentario',
      'preencher_perfil',
      'perguntar_atividade',
    ];

    const categories = options.map((category) =>
      missaoCategoriasRepository.create({ nome: category })
    );

    await Promise.all(
      categories.map(
        async (category) => await missaoCategoriasRepository.save(category)
      )
    );
  }
}
