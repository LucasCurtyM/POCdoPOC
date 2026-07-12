import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1750865159045 implements MigrationInterface {
    name = 'Migration1750865159045'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "qrcode_confirmacao_presenca" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying NOT NULL, "qrCodeId" uuid NOT NULL, "atividadeId" uuid NOT NULL, "participanteId" uuid NOT NULL, CONSTRAINT "PK_566316808604dc331392cd493bf" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "qrcode_confirmacao_presenca" ADD CONSTRAINT "FK_4467200176ea281d8a562737c6d" FOREIGN KEY ("qrCodeId") REFERENCES "qrcode_sala"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "qrcode_confirmacao_presenca" ADD CONSTRAINT "FK_997ec744927d202acb074d6f2db" FOREIGN KEY ("participanteId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "qrcode_confirmacao_presenca" ADD CONSTRAINT "FK_f04a56f758e86ca277ebd7dcf13" FOREIGN KEY ("atividadeId") REFERENCES "atividade"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "qrcode_confirmacao_presenca" DROP CONSTRAINT "FK_f04a56f758e86ca277ebd7dcf13"`);
        await queryRunner.query(`ALTER TABLE "qrcode_confirmacao_presenca" DROP CONSTRAINT "FK_997ec744927d202acb074d6f2db"`);
        await queryRunner.query(`ALTER TABLE "qrcode_confirmacao_presenca" DROP CONSTRAINT "FK_4467200176ea281d8a562737c6d"`);
        await queryRunner.query(`DROP TABLE "qrcode_confirmacao_presenca"`);
    }

}
