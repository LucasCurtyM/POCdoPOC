import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1726061729546 implements MigrationInterface {
    name = 'Migration1726061729546'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade_reacoes" DROP CONSTRAINT "FK_1dc2bbfcfe3c2a4e380c0414426"`);
        await queryRunner.query(`ALTER TABLE "atividade_reacoes" RENAME COLUMN "avaliacaoCategoriaId" TO "reacaoCategoriaId"`);
        await queryRunner.query(`ALTER TABLE "atividade_reacoes" ADD CONSTRAINT "FK_87859b1b4faf3bcf915212188aa" FOREIGN KEY ("reacaoCategoriaId") REFERENCES "atividade_reacao_categorias"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade_reacoes" DROP CONSTRAINT "FK_87859b1b4faf3bcf915212188aa"`);
        await queryRunner.query(`ALTER TABLE "atividade_reacoes" RENAME COLUMN "reacaoCategoriaId" TO "avaliacaoCategoriaId"`);
        await queryRunner.query(`ALTER TABLE "atividade_reacoes" ADD CONSTRAINT "FK_1dc2bbfcfe3c2a4e380c0414426" FOREIGN KEY ("avaliacaoCategoriaId") REFERENCES "atividade_reacao_categorias"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
