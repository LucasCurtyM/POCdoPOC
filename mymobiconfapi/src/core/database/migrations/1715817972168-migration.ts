import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1715817972168 implements MigrationInterface {
    name = 'Migration1715817972168'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade" ADD "deletedAt" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade" DROP COLUMN "deletedAt"`);
    }

}
