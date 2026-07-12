import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1743765702848 implements MigrationInterface {
    name = 'Migration1743765702848'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "evento_comentarios_sentimentos" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "pos" integer NOT NULL, "neu" integer NOT NULL, "neg" integer NOT NULL, "eventoComentarioId" uuid NOT NULL, CONSTRAINT "REL_8e0268a9a2ac98aca6aa1e4411" UNIQUE ("eventoComentarioId"), CONSTRAINT "PK_f62163744314154a6ab9cfbcda9" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "evento_comentarios" ADD "sentimentosId" uuid`);
        await queryRunner.query(`ALTER TABLE "evento_comentarios" ADD CONSTRAINT "UQ_35818a8c2766862e0be1b3b302e" UNIQUE ("sentimentosId")`);
        await queryRunner.query(`ALTER TABLE "evento_comentarios_sentimentos" ADD CONSTRAINT "FK_8e0268a9a2ac98aca6aa1e44115" FOREIGN KEY ("eventoComentarioId") REFERENCES "evento_comentarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "evento_comentarios" ADD CONSTRAINT "FK_35818a8c2766862e0be1b3b302e" FOREIGN KEY ("sentimentosId") REFERENCES "evento_comentarios_sentimentos"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_comentarios" DROP CONSTRAINT "FK_35818a8c2766862e0be1b3b302e"`);
        await queryRunner.query(`ALTER TABLE "evento_comentarios_sentimentos" DROP CONSTRAINT "FK_8e0268a9a2ac98aca6aa1e44115"`);
        await queryRunner.query(`ALTER TABLE "evento_comentarios" DROP CONSTRAINT "UQ_35818a8c2766862e0be1b3b302e"`);
        await queryRunner.query(`ALTER TABLE "evento_comentarios" DROP COLUMN "sentimentosId"`);
        await queryRunner.query(`DROP TABLE "evento_comentarios_sentimentos"`);
    }

}
