import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1756762394274 implements MigrationInterface {
    name = 'Migration1756762394274'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "participante_conexoes_status" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nome" character varying NOT NULL, CONSTRAINT "UQ_dd10a1fa69353b645ff8a33a8bf" UNIQUE ("nome"), CONSTRAINT "UQ_dd10a1fa69353b645ff8a33a8bf" UNIQUE ("nome"), CONSTRAINT "PK_bb3571c6ff3d910ff5a03b2de9a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "participante_conexoes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "remetenteId" uuid NOT NULL, "destinatarioId" uuid NOT NULL, "statusId" uuid NOT NULL, CONSTRAINT "PK_1fd8aa5c3752b8b889fa05fe5c0" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "participante_conexoes" ADD CONSTRAINT "FK_1ab9004114f797bda55c0367ea6" FOREIGN KEY ("remetenteId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "participante_conexoes" ADD CONSTRAINT "FK_985c51b69f0d023f0496389d03b" FOREIGN KEY ("destinatarioId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "participante_conexoes" ADD CONSTRAINT "FK_90289a7dbd8b9d59ed5c0a28965" FOREIGN KEY ("statusId") REFERENCES "participante_conexoes_status"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_conexoes" DROP CONSTRAINT "FK_90289a7dbd8b9d59ed5c0a28965"`);
        await queryRunner.query(`ALTER TABLE "participante_conexoes" DROP CONSTRAINT "FK_985c51b69f0d023f0496389d03b"`);
        await queryRunner.query(`ALTER TABLE "participante_conexoes" DROP CONSTRAINT "FK_1ab9004114f797bda55c0367ea6"`);
        await queryRunner.query(`DROP TABLE "participante_conexoes"`);
        await queryRunner.query(`DROP TABLE "participante_conexoes_status"`);
    }

}
