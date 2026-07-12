import { MigrationInterface, QueryRunner } from 'typeorm';

export class Migration1750866144661 implements MigrationInterface {
  name = 'Migration1750866144661';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TABLE IF EXISTS "participantes_qrcodes_presencas"`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {}
}
