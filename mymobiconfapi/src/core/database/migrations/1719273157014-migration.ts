import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1719273157014 implements MigrationInterface {
    name = 'Migration1719273157014'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores" ADD "deletedAt" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores" DROP COLUMN "deletedAt"`);
    }

}
