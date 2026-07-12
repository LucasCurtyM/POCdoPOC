import { MissaoCategoria } from '../../entities/gamificacao/missao-categoria.entity';
import { ParticipanteAcoesCategoria } from '../../entities/gamificacao/participante-acoes-categoria.entity';
import { DataSource } from 'typeorm';
import { Seeder, SeederFactoryManager } from 'typeorm-extension';

export class CheckinEstandeCategoriaSeeder implements Seeder {
  track = true;
  async run(
    dataSource: DataSource,
    factoryManager: SeederFactoryManager
  ): Promise<any> {
    const missaoCategoriasRepository = dataSource.getRepository(MissaoCategoria);
    const participanteAcoesCategoriaRepository = dataSource.getRepository(
      ParticipanteAcoesCategoria
    );

    const categoryName = 'checkin_estande';

    // Seed MissaoCategoria
    const missaoExistente = await missaoCategoriasRepository.findOneBy({
      nome: categoryName,
    });
    if (!missaoExistente) {
      const category = missaoCategoriasRepository.create({ nome: categoryName });
      await missaoCategoriasRepository.save(category);
    }

    // Seed ParticipanteAcoesCategoria
    const acaoExistente = await participanteAcoesCategoriaRepository.findOneBy({
      nome: categoryName,
    });
    if (!acaoExistente) {
      const acao = participanteAcoesCategoriaRepository.create({
        nome: categoryName,
      });
      await participanteAcoesCategoriaRepository.save(acao);
    }
  }
}
