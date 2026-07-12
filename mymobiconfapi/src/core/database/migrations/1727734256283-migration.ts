import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1727734256283 implements MigrationInterface {
    name = 'Migration1727734256283'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "atividade_comentario_relevancia" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "comentarioId" uuid NOT NULL, "participanteId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "createdBy" character varying NOT NULL, "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedBy" character varying NOT NULL, CONSTRAINT "PK_7378753d6463bf5b4086c5868c5" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "atividade_comentario_relevancia" ADD CONSTRAINT "FK_43768bbb08569d515466a2c721c" FOREIGN KEY ("participanteId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "atividade_comentario_relevancia" ADD CONSTRAINT "FK_c5a33b4c353258f55c49434775a" FOREIGN KEY ("comentarioId") REFERENCES "atividade_comentarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade_comentario_relevancia" DROP CONSTRAINT "FK_c5a33b4c353258f55c49434775a"`);
        await queryRunner.query(`ALTER TABLE "atividade_comentario_relevancia" DROP CONSTRAINT "FK_43768bbb08569d515466a2c721c"`);
        await queryRunner.query(`DROP TABLE "atividade_comentario_relevancia"`);
    }

}
