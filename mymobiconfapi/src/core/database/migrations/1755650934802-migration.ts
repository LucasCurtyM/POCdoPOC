import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1755650934802 implements MigrationInterface {
  name = 'Migration1755650934802';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "missao_participante" 
            ALTER COLUMN "dia" TYPE DATE 
            USING DATE("dia");
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "missao_participante" 
            ALTER COLUMN "dia" TYPE TIMESTAMP WITHOUT TIME ZONE 
            USING "dia"::TIMESTAMP;
        `);
  }
}
