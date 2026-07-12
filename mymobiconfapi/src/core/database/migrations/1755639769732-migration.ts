import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1755639769732 implements MigrationInterface {
  name = 'Migration1755639769732';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "missao" 
            ALTER COLUMN "dia" TYPE TIMESTAMP WITHOUT TIME ZONE 
            USING "dia"::TIMESTAMP;
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "missao" 
            ALTER COLUMN "dia" TYPE DATE 
            USING DATE("dia");
        `);
  }
}
