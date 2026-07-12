import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1756743926852 implements MigrationInterface {
    name = 'Migration1756743926852'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "escolaridade"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "setor"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "setorId" character varying`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "escolaridadeId" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "escolaridadeId"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "setorId"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "setor" character varying`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "escolaridade" character varying`);
    }

}
