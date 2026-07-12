import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1751467873358 implements MigrationInterface {
  name = 'Migration1751467873358';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "endereco_evento" ALTER COLUMN "numero" TYPE character varying USING "numero"::text`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "endereco_evento" DROP COLUMN "numero"`
    );
    await queryRunner.query(
      `ALTER TABLE "endereco_evento" ADD "numero" integer NOT NULL`
    );
  }
}
