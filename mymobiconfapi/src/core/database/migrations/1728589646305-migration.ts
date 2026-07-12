import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1728589646305 implements MigrationInterface {
    name = 'Migration1728589646305'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "escolaridade" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "escolaridade"`);
    }

}
