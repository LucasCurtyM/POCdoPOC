import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1750430269036 implements MigrationInterface {
    name = 'Migration1750430269036'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "duvida" ADD "lida" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "duvida" DROP COLUMN "lida"`);
    }

}
