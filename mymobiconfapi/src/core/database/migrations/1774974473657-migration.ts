import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1774974473657 implements MigrationInterface {
    name = 'Migration1774974473657'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "evento_estandes_imagem" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "url" character varying NOT NULL, "s3Key" character varying, "fileName" character varying, "fileSize" integer, "mimeType" character varying, "estandeId" uuid, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "createdBy" character varying NOT NULL, "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedBy" character varying NOT NULL, CONSTRAINT "REL_935a825bd61f2c9fc0193c9934" UNIQUE ("estandeId"), CONSTRAINT "PK_896e38271ef4f92d5f2c57cdff5" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "evento_estandes_horarios" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "dataInicio" TIMESTAMP NOT NULL, "dataFim" TIMESTAMP NOT NULL, "estandeId" uuid NOT NULL, CONSTRAINT "PK_90ca9bb53bc460e2e39d54a5cdf" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "qrcode_estande_presenca" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "estandeId" uuid NOT NULL, "participanteId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_29db2d44901d37bf9822ae82a6a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "evento_estandes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nome" character varying NOT NULL, "descricao" text, "eventoId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "createdBy" character varying NOT NULL, "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedBy" character varying NOT NULL, "deletedAt" TIMESTAMP, CONSTRAINT "PK_748899b4ec6ed68e7e86f11b6a1" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "evento_estandes_imagem" ADD CONSTRAINT "FK_935a825bd61f2c9fc0193c9934b" FOREIGN KEY ("estandeId") REFERENCES "evento_estandes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "evento_estandes_horarios" ADD CONSTRAINT "FK_493abd6913a86c32a5c24293768" FOREIGN KEY ("estandeId") REFERENCES "evento_estandes"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "qrcode_estande_presenca" ADD CONSTRAINT "FK_1a1e8bafa1982d7484cb985e5f2" FOREIGN KEY ("estandeId") REFERENCES "evento_estandes"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "qrcode_estande_presenca" ADD CONSTRAINT "FK_e15afece18305c8298cc35e0770" FOREIGN KEY ("participanteId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "evento_estandes" ADD CONSTRAINT "FK_f9ca303c63203e651fd776851f3" FOREIGN KEY ("eventoId") REFERENCES "evento"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_estandes" DROP CONSTRAINT "FK_f9ca303c63203e651fd776851f3"`);
        await queryRunner.query(`ALTER TABLE "qrcode_estande_presenca" DROP CONSTRAINT "FK_e15afece18305c8298cc35e0770"`);
        await queryRunner.query(`ALTER TABLE "qrcode_estande_presenca" DROP CONSTRAINT "FK_1a1e8bafa1982d7484cb985e5f2"`);
        await queryRunner.query(`ALTER TABLE "evento_estandes_horarios" DROP CONSTRAINT "FK_493abd6913a86c32a5c24293768"`);
        await queryRunner.query(`ALTER TABLE "evento_estandes_imagem" DROP CONSTRAINT "FK_935a825bd61f2c9fc0193c9934b"`);
        await queryRunner.query(`DROP TABLE "evento_estandes"`);
        await queryRunner.query(`DROP TABLE "qrcode_estande_presenca"`);
        await queryRunner.query(`DROP TABLE "evento_estandes_horarios"`);
        await queryRunner.query(`DROP TABLE "evento_estandes_imagem"`);
    }

}
