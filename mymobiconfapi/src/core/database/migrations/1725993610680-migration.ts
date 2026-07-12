import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1725993610680 implements MigrationInterface {
    name = 'Migration1725993610680'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "gamificacao" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "ativo" boolean NOT NULL, "numeroMissoes" integer NOT NULL, "premio" character varying NOT NULL, "eventoId" uuid NOT NULL, "tagId" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "createdBy" character varying NOT NULL, "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedBy" character varying NOT NULL, CONSTRAINT "PK_ca7b32eb568343904948587e62b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "missao_categoria" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nome" character varying NOT NULL, CONSTRAINT "PK_bf83606f66e2701115140d87405" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "missao" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "n" integer NOT NULL, "dia" TIMESTAMP NOT NULL, "repetivel" boolean NOT NULL, "reciclavel" boolean NOT NULL, "entidadeId" character varying NOT NULL, "gamificacaoId" uuid NOT NULL, "missaoCategoriaId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "createdBy" character varying NOT NULL, "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedBy" character varying NOT NULL, CONSTRAINT "PK_5254bad80a71efbb5ffa5ffd7c8" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "missao_participante" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "progresso" integer NOT NULL, "concluida" boolean NOT NULL, "participanteId" uuid NOT NULL, "missaoId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_65ee5f7765cd5b538dc9155f20c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "sorteio" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "numero" character varying NOT NULL, "participanteId" uuid NOT NULL, "gamificacaoId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_d2428e05d9aeca09009f5e29c71" UNIQUE ("numero"), CONSTRAINT "PK_df31f28ac09a10e4a0d54902382" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "participante_acoes_categoria" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nome" character varying NOT NULL, CONSTRAINT "PK_b31008cfdb40a4aeb7bc325b125" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "participante_acoes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "eventoId" uuid NOT NULL, "acaoCategoriaId" uuid NOT NULL, "participanteId" uuid NOT NULL, "entidadeId" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_c8409f98144960315ac0a477213" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "atividade_comentarios" DROP COLUMN "assunto"`);
        await queryRunner.query(`ALTER TABLE "gamificacao" ADD CONSTRAINT "FK_ec3165c4e75135c6bc266184406" FOREIGN KEY ("eventoId") REFERENCES "evento"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "missao" ADD CONSTRAINT "FK_8e5b48e71743ca4aa3cf18e5cae" FOREIGN KEY ("gamificacaoId") REFERENCES "gamificacao"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "missao" ADD CONSTRAINT "FK_7589a8c34ac1e74f7bb578927ae" FOREIGN KEY ("missaoCategoriaId") REFERENCES "missao_categoria"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "missao_participante" ADD CONSTRAINT "FK_6fe108108866deca92fd0a9c91d" FOREIGN KEY ("participanteId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "missao_participante" ADD CONSTRAINT "FK_9fbc26de57f38fa281bdd1754aa" FOREIGN KEY ("missaoId") REFERENCES "missao"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "sorteio" ADD CONSTRAINT "FK_d907f7e70baf24609393a0a17ca" FOREIGN KEY ("participanteId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "sorteio" ADD CONSTRAINT "FK_4a3c34bac605520f21de5fc7eb8" FOREIGN KEY ("gamificacaoId") REFERENCES "gamificacao"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "participante_acoes" ADD CONSTRAINT "FK_b5b72d40dcab2d59332c04aca8d" FOREIGN KEY ("eventoId") REFERENCES "evento"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "participante_acoes" ADD CONSTRAINT "FK_73b61294c5fee8332a615d31d6c" FOREIGN KEY ("participanteId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "participante_acoes" ADD CONSTRAINT "FK_c6933978873c6536b08d9bd4256" FOREIGN KEY ("acaoCategoriaId") REFERENCES "participante_acoes_categoria"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_acoes" DROP CONSTRAINT "FK_c6933978873c6536b08d9bd4256"`);
        await queryRunner.query(`ALTER TABLE "participante_acoes" DROP CONSTRAINT "FK_73b61294c5fee8332a615d31d6c"`);
        await queryRunner.query(`ALTER TABLE "participante_acoes" DROP CONSTRAINT "FK_b5b72d40dcab2d59332c04aca8d"`);
        await queryRunner.query(`ALTER TABLE "sorteio" DROP CONSTRAINT "FK_4a3c34bac605520f21de5fc7eb8"`);
        await queryRunner.query(`ALTER TABLE "sorteio" DROP CONSTRAINT "FK_d907f7e70baf24609393a0a17ca"`);
        await queryRunner.query(`ALTER TABLE "missao_participante" DROP CONSTRAINT "FK_9fbc26de57f38fa281bdd1754aa"`);
        await queryRunner.query(`ALTER TABLE "missao_participante" DROP CONSTRAINT "FK_6fe108108866deca92fd0a9c91d"`);
        await queryRunner.query(`ALTER TABLE "missao" DROP CONSTRAINT "FK_7589a8c34ac1e74f7bb578927ae"`);
        await queryRunner.query(`ALTER TABLE "missao" DROP CONSTRAINT "FK_8e5b48e71743ca4aa3cf18e5cae"`);
        await queryRunner.query(`ALTER TABLE "gamificacao" DROP CONSTRAINT "FK_ec3165c4e75135c6bc266184406"`);
        await queryRunner.query(`ALTER TABLE "atividade_comentarios" ADD "assunto" character varying NOT NULL`);
        await queryRunner.query(`DROP TABLE "participante_acoes"`);
        await queryRunner.query(`DROP TABLE "participante_acoes_categoria"`);
        await queryRunner.query(`DROP TABLE "sorteio"`);
        await queryRunner.query(`DROP TABLE "missao_participante"`);
        await queryRunner.query(`DROP TABLE "missao"`);
        await queryRunner.query(`DROP TABLE "missao_categoria"`);
        await queryRunner.query(`DROP TABLE "gamificacao"`);
    }

}
