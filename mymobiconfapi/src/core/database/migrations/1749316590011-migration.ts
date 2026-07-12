import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1749316590011 implements MigrationInterface {
    name = 'Migration1749316590011'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores" ALTER COLUMN "url" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores" ALTER COLUMN "url" SET NOT NULL`);
    }

}
