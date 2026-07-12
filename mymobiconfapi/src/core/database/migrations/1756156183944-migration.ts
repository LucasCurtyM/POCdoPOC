import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1756156183944 implements MigrationInterface {
    name = 'Migration1756156183944'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "empresa"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "cargo"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "cargo" character varying`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "empresa" character varying`);
    }

}
