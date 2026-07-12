import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1756156410118 implements MigrationInterface {
    name = 'Migration1756156410118'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "setor" character varying`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "linkedin" character varying`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "instagram" character varying`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "lattes" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "lattes"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "instagram"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "linkedin"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "setor"`);
    }

}
