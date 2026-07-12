import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1719874121118 implements MigrationInterface {
    name = 'Migration1719874121118'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_comentarios" DROP COLUMN "assunto"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_comentarios" ADD "assunto" character varying NOT NULL`);
    }

}
