import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1718821364769 implements MigrationInterface {
    name = 'Migration1718821364769'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_avisos" ADD "deletedAt" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_avisos" DROP COLUMN "deletedAt"`);
    }

}
