import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1728509152330 implements MigrationInterface {
    name = 'Migration1728509152330'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "telefone" character varying`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "estado" character varying`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "cidade" character varying`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "empresa" character varying`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "cargo" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "cargo"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "empresa"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "cidade"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "estado"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "telefone"`);
    }

}
