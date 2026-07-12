import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1727125719580 implements MigrationInterface {
    name = 'Migration1727125719580'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "questionario" ADD "deletedAt" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "questionario" DROP COLUMN "deletedAt"`);
    }

}
