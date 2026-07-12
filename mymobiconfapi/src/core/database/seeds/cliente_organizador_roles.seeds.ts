import { ClienteOrganizadoresRoles } from '../../entities/cliente/cliente-organizadores-roles.entity';
import { DataSource } from 'typeorm';
import { Seeder, SeederFactoryManager } from 'typeorm-extension';

export class ClienteOrganizadorRolesSeeder implements Seeder {
  track = true;
  async run(
    dataSource: DataSource,
    factoryManager: SeederFactoryManager
  ): Promise<any> {
    const repository = dataSource.getRepository(ClienteOrganizadoresRoles);

    const options = ['admin', 'organizador', 'chair'];

    const types = options.map((type) => repository.create({ nome: type }));

    await Promise.all(types.map(async (type) => await repository.save(type)));
  }
}
