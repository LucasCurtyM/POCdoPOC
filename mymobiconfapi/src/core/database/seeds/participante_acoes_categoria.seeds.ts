import { ParticipanteAcoesCategoria } from '../../entities/gamificacao/participante-acoes-categoria.entity';
import { DataSource } from 'typeorm';
import { Seeder, SeederFactoryManager } from 'typeorm-extension';

export class ParticipanteAcoesCategoriaSeeder implements Seeder {
  track = true;
  async run(
    dataSource: DataSource,
    factoryManager: SeederFactoryManager
  ): Promise<any> {
    const participanteAcoesCategoriaRepository = dataSource.getRepository(
      ParticipanteAcoesCategoria
    );

    const options = [
      'responder_questionario',
      'reagir_atividade',
      'comentar_atividade',
      'comentar_evento',
      'remover_comentario_evento',
      'adicionar_a_agenda',
      'remover_da_agenda',
      'like_comentario',
      'dislike_comentario',
      'checkin',
      'perguntar_atividade',
      'remover_pergunta_atividade',
    ];

    const categories = options.map((category) =>
      participanteAcoesCategoriaRepository.create({ nome: category })
    );

    await Promise.all(
      categories.map(
        async (category) =>
          await participanteAcoesCategoriaRepository.save(category)
      )
    );
  }
}
