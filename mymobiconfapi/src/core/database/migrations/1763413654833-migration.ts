import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1763413654833 implements MigrationInterface {
    name = 'Migration1763413654833'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "evento_configuracoes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "eventoId" uuid NOT NULL, "galeriaAtivada" boolean NOT NULL DEFAULT false, "galeriaRequerCuradoria" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "createdBy" character varying NOT NULL, "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedBy" character varying NOT NULL, CONSTRAINT "REL_11768f4819aa58a4bfeb5d9d7f" UNIQUE ("eventoId"), CONSTRAINT "PK_44caa1ccbde9bf2898c0bd8e83e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "galeria_imagem_status" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nome" character varying NOT NULL, CONSTRAINT "UQ_3a10e0ce356a603b6119c6e12d1" UNIQUE ("nome"), CONSTRAINT "UQ_3a10e0ce356a603b6119c6e12d1" UNIQUE ("nome"), CONSTRAINT "PK_0d470e492eb8cd235423c8d922c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "galeria_imagem" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "eventoId" uuid NOT NULL, "participanteId" character varying NOT NULL, "url" character varying NOT NULL, "tamanhoOriginal" integer NOT NULL, "tamanhoConvertido" integer NOT NULL, "aprovada" boolean NOT NULL DEFAULT true, "status" character varying NOT NULL DEFAULT 'ativo', "statusId" character varying NOT NULL, "likes" integer NOT NULL DEFAULT '0', "denuncias" integer NOT NULL DEFAULT '0', "deletedAt" TIMESTAMP, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "createdBy" character varying NOT NULL, "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedBy" character varying NOT NULL, "compartilhavel" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_cdaecacb854510079eef8daff7b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "galeria_imagem_denuncia" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "imagemId" uuid NOT NULL, "participanteId" uuid NOT NULL, "mensagem" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "createdBy" character varying NOT NULL, CONSTRAINT "PK_9011ad32673c9aea730a3ebf31d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "galeria_imagem_like" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "imagemId" uuid NOT NULL, "participanteId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "createdBy" character varying NOT NULL, CONSTRAINT "PK_e3f2d3e06ac23a5c5abf1e7212f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "evento" ADD "galeriaRequerCuradoria" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "evento_configuracoes" ADD CONSTRAINT "FK_11768f4819aa58a4bfeb5d9d7f0" FOREIGN KEY ("eventoId") REFERENCES "evento"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem" ADD CONSTRAINT "FK_4f71970a607442f5ea19b6f2f5b" FOREIGN KEY ("eventoId") REFERENCES "evento"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem_denuncia" ADD CONSTRAINT "FK_12547e2c69b840aa4e19fd6d9f4" FOREIGN KEY ("imagemId") REFERENCES "galeria_imagem"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem_denuncia" ADD CONSTRAINT "FK_f136e65b299b14282087d94517c" FOREIGN KEY ("participanteId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem_like" ADD CONSTRAINT "FK_922d7e26db26ad4f217f37b5562" FOREIGN KEY ("imagemId") REFERENCES "galeria_imagem"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem_like" ADD CONSTRAINT "FK_708a9ced7130f75199d26e93095" FOREIGN KEY ("participanteId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "galeria_imagem_like" DROP CONSTRAINT "FK_708a9ced7130f75199d26e93095"`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem_like" DROP CONSTRAINT "FK_922d7e26db26ad4f217f37b5562"`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem_denuncia" DROP CONSTRAINT "FK_f136e65b299b14282087d94517c"`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem_denuncia" DROP CONSTRAINT "FK_12547e2c69b840aa4e19fd6d9f4"`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem" DROP CONSTRAINT "FK_4f71970a607442f5ea19b6f2f5b"`);
        await queryRunner.query(`ALTER TABLE "evento_configuracoes" DROP CONSTRAINT "FK_11768f4819aa58a4bfeb5d9d7f0"`);
        await queryRunner.query(`ALTER TABLE "evento" DROP COLUMN "galeriaRequerCuradoria"`);
        await queryRunner.query(`DROP TABLE "galeria_imagem_like"`);
        await queryRunner.query(`DROP TABLE "galeria_imagem_denuncia"`);
        await queryRunner.query(`DROP TABLE "galeria_imagem"`);
        await queryRunner.query(`DROP TABLE "galeria_imagem_status"`);
        await queryRunner.query(`DROP TABLE "evento_configuracoes"`);
    }

}
