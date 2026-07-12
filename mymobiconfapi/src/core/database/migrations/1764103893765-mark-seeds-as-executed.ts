import { MigrationInterface, QueryRunner } from 'typeorm';

export class MarkSeedsAsExecuted1764103893765 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Removed space between async and up
    // Check if seeds table exists
    const hasTable = await queryRunner.hasTable('seeds');

    if (!hasTable) {
      await queryRunner.query(
        `CREATE TABLE "seeds" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "timestamp" integer NOT NULL, "duration" integer NOT NULL, CONSTRAINT "PK_34293297a7ebc48206148384b65" PRIMARY KEY ("id"))`
      );
    }

    const seedsToMark = [
      'AtividadeCategoriaSeeder',
      'AtividadeReacaoCategoriasSeeder',
      'MissaoCategoriaSeeder',
      'ParticipanteAcoesCategoriaSeeder',
      'ClienteOrganizadorRolesSeeder',
      'EscolaridadeCategoriasSeeder',
      'AreasProfissionaisCategoriasSeeder',
      'ParticipanteConexoesStatusSeeder',
      'GaleriaImagemStatusSeeder',
    ];

    for (const seedName of seedsToMark) {
      const alreadyExists = await queryRunner.query(
        `SELECT * FROM "seeds" WHERE "name" = '${seedName}'`
      );

      if (alreadyExists.length === 0) {
        await queryRunner.query(
          `INSERT INTO "seeds" ("name", "timestamp", "duration") VALUES ('${seedName}', 0, 0)`
        );
      }
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const seedsToMark = [
      'AtividadeCategoriaSeeder',
      'AtividadeReacaoCategoriasSeeder',
      'MissaoCategoriaSeeder',
      'ParticipanteAcoesCategoriaSeeder',
      'ClienteOrganizadorRolesSeeder',
      'EscolaridadeCategoriasSeeder',
      'AreasProfissionaisCategoriasSeeder',
      'ParticipanteConexoesStatusSeeder',
      'GaleriaImagemStatusSeeder',
    ];

    for (const seedName of seedsToMark) {
      await queryRunner.query(
        `DELETE FROM "seeds" WHERE "name" = '${seedName}'`
      );
    }
  }
}
