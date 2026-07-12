import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1763415618531 implements MigrationInterface {
    name = 'Migration1763415618531'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "galeria_imagem" DROP COLUMN "status"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "galeria_imagem" ADD "status" character varying NOT NULL DEFAULT 'ativo'`);
    }

}
