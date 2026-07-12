import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1756317687159 implements MigrationInterface {
  name = 'Migration1756317687159';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "atividade" DROP CONSTRAINT "FK_76f48b40c32158123051b7a4827"`
    );
    await queryRunner.query(
      `ALTER TABLE "atividade" ALTER COLUMN "categoriaId" DROP NOT NULL`
    );
    await queryRunner.query(
      `ALTER TABLE "atividade" ADD CONSTRAINT "FK_76f48b40c32158123051b7a4827" FOREIGN KEY ("categoriaId") REFERENCES "atividade_categorias"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "atividade" DROP CONSTRAINT "FK_76f48b40c32158123051b7a4827"`
    );
    await queryRunner.query(
      `ALTER TABLE "atividade" ALTER COLUMN "categoriaId" SET NOT NULL`
    );
    await queryRunner.query(
      `ALTER TABLE "atividade" ADD CONSTRAINT "FK_76f48b40c32158123051b7a4827" FOREIGN KEY ("categoriaId") REFERENCES "atividade_categorias"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`
    );
  }
}
