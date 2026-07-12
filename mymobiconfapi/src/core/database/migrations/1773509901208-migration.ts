import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1773509901208 implements MigrationInterface {
    name = 'Migration1773509901208'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_codigo" ADD "ativo" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "evento_codigo" DROP CONSTRAINT "UQ_ff69a738bd991ada26aef1f63e6"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_codigo" ADD CONSTRAINT "UQ_ff69a738bd991ada26aef1f63e6" UNIQUE ("codigo")`);
        await queryRunner.query(`ALTER TABLE "evento_codigo" DROP COLUMN "ativo"`);
    }

}
