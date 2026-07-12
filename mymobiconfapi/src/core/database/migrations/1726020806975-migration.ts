import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1726020806975 implements MigrationInterface {
    name = 'Migration1726020806975'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "atividade_reacao_categorias" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nome" character varying NOT NULL, CONSTRAINT "UQ_1b53072b083896b9cb5c74b68f8" UNIQUE ("nome"), CONSTRAINT "PK_2a69729ff0ffe2b68aed5b94836" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "atividade_reacoes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nota" integer NOT NULL, "participanteId" uuid NOT NULL, "atividadeId" uuid NOT NULL, "avaliacaoCategoriaId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "createdBy" character varying NOT NULL, "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedBy" character varying NOT NULL, CONSTRAINT "PK_2ecd70c74c63e2afd1c8e8842d2" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "atividade_reacoes" ADD CONSTRAINT "FK_d3a83928db287c545438f72fec2" FOREIGN KEY ("participanteId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "atividade_reacoes" ADD CONSTRAINT "FK_29a6ce058012fad83469710df77" FOREIGN KEY ("atividadeId") REFERENCES "atividade"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "atividade_reacoes" ADD CONSTRAINT "FK_1dc2bbfcfe3c2a4e380c0414426" FOREIGN KEY ("avaliacaoCategoriaId") REFERENCES "atividade_reacao_categorias"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade_reacoes" DROP CONSTRAINT "FK_1dc2bbfcfe3c2a4e380c0414426"`);
        await queryRunner.query(`ALTER TABLE "atividade_reacoes" DROP CONSTRAINT "FK_29a6ce058012fad83469710df77"`);
        await queryRunner.query(`ALTER TABLE "atividade_reacoes" DROP CONSTRAINT "FK_d3a83928db287c545438f72fec2"`);
        await queryRunner.query(`DROP TABLE "atividade_reacoes"`);
        await queryRunner.query(`DROP TABLE "atividade_reacao_categorias"`);
    }

}
