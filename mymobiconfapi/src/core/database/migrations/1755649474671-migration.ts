import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1755649474671 implements MigrationInterface {
  name = 'Migration1755649474671';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "missao_participante" 
            ALTER COLUMN "dia" TYPE TIMESTAMP WITHOUT TIME ZONE 
            USING "dia"::TIMESTAMP;
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "missao_participante" 
            ALTER COLUMN "dia" TYPE DATE 
            USING DATE("dia");
        `);
  }
}
