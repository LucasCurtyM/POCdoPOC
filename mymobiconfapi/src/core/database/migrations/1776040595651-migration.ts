import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1776040595651 implements MigrationInterface {
    name = 'Migration1776040595651'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "linkCurriculo" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "linkCurriculo"`);
    }

}
