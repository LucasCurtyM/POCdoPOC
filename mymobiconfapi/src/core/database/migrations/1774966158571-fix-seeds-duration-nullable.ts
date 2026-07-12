import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixSeedsDurationNullable1774966158571 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "seeds" ALTER COLUMN "duration" DROP NOT NULL`
    );
    await queryRunner.query(
      `ALTER TABLE "seeds" ALTER COLUMN "duration" SET DEFAULT 0`
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "seeds" ALTER COLUMN "duration" DROP DEFAULT`
    );
    await queryRunner.query(
      `ALTER TABLE "seeds" ALTER COLUMN "duration" SET NOT NULL`
    );
  }
}
