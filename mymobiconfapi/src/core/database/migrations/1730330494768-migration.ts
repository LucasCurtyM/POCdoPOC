import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1730330494768 implements MigrationInterface {
  name = 'Migration1730330494768';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "evento_comentarios" ADD "deletedAt" TIMESTAMP`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "evento_comentarios" DROP COLUMN "deletedAt"`
    );
  }
}
