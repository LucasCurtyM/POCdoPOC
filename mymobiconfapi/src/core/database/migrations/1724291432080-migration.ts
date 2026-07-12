import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1724291432080 implements MigrationInterface {
    name = 'Migration1724291432080'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "tag" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nome" character varying NOT NULL, "sigla" character varying NOT NULL, "eventoId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "createdBy" character varying NOT NULL, "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedBy" character varying NOT NULL, "deletedAt" TIMESTAMP, CONSTRAINT "PK_8e4052373c579afc1471f526760" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "atividade_tags_tag" ("atividadeId" uuid NOT NULL, "tagId" uuid NOT NULL, CONSTRAINT "PK_0ee3ecb1aa237c0cfdb7aeac20a" PRIMARY KEY ("atividadeId", "tagId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_2ebf7bf047fd28c23417983cf0" ON "atividade_tags_tag" ("atividadeId") `);
        await queryRunner.query(`CREATE INDEX "IDX_fe1adf7ad33c755efea291be3c" ON "atividade_tags_tag" ("tagId") `);
        await queryRunner.query(`ALTER TABLE "tag" ADD CONSTRAINT "FK_8ff710e0c6e5c958ed9762065a5" FOREIGN KEY ("eventoId") REFERENCES "evento"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "atividade_tags_tag" ADD CONSTRAINT "FK_2ebf7bf047fd28c23417983cf01" FOREIGN KEY ("atividadeId") REFERENCES "atividade"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "atividade_tags_tag" ADD CONSTRAINT "FK_fe1adf7ad33c755efea291be3cb" FOREIGN KEY ("tagId") REFERENCES "tag"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade_tags_tag" DROP CONSTRAINT "FK_fe1adf7ad33c755efea291be3cb"`);
        await queryRunner.query(`ALTER TABLE "atividade_tags_tag" DROP CONSTRAINT "FK_2ebf7bf047fd28c23417983cf01"`);
        await queryRunner.query(`ALTER TABLE "tag" DROP CONSTRAINT "FK_8ff710e0c6e5c958ed9762065a5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_fe1adf7ad33c755efea291be3c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2ebf7bf047fd28c23417983cf0"`);
        await queryRunner.query(`DROP TABLE "atividade_tags_tag"`);
        await queryRunner.query(`DROP TABLE "tag"`);
    }

}
