import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1773948350000 implements MigrationInterface {
    name = 'Migration1773948350000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "pais" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "pais"`);
    }
}
