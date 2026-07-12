import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1754061387640 implements MigrationInterface {
    name = 'Migration1754061387640'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "atividade_configuracoes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "checkin" boolean NOT NULL DEFAULT false, "perguntar" boolean NOT NULL DEFAULT false, "atividadeId" uuid NOT NULL, CONSTRAINT "REL_807d6c3e17f8c2f22916600d38" UNIQUE ("atividadeId"), CONSTRAINT "PK_071f8d8e2e090fc8b241c1a49c6" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "atividade" DROP COLUMN "nota"`);
        await queryRunner.query(`ALTER TABLE "atividade" DROP COLUMN "responsavel"`);
        await queryRunner.query(`ALTER TABLE "atividade" DROP COLUMN "assunto"`);
        await queryRunner.query(`ALTER TABLE "atividade_configuracoes" ADD CONSTRAINT "FK_807d6c3e17f8c2f22916600d386" FOREIGN KEY ("atividadeId") REFERENCES "atividade"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "atividade_configuracoes" DROP CONSTRAINT "FK_807d6c3e17f8c2f22916600d386"`);
        await queryRunner.query(`ALTER TABLE "atividade" ADD "assunto" character varying`);
        await queryRunner.query(`ALTER TABLE "atividade" ADD "responsavel" character varying`);
        await queryRunner.query(`ALTER TABLE "atividade" ADD "nota" integer`);
        await queryRunner.query(`DROP TABLE "atividade_configuracoes"`);
    }

}
