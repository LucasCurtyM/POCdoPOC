import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1756745178131 implements MigrationInterface {
    name = 'Migration1756745178131'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "participante_escolaridade_categorias" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nome" character varying NOT NULL, CONSTRAINT "PK_ee85c8ec38533b448e34f8ff2c8" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "participante_areas_profissionais_categorias" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nome" character varying NOT NULL, CONSTRAINT "PK_8bc6027a0aa03e60df7f84c370d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "setorId"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "setorId" uuid`);
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "escolaridadeId"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "escolaridadeId" uuid`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD CONSTRAINT "FK_8657ca058985377d01335633890" FOREIGN KEY ("escolaridadeId") REFERENCES "participante_escolaridade_categorias"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD CONSTRAINT "FK_e5b931a2f6d2e620c488506ee1f" FOREIGN KEY ("setorId") REFERENCES "participante_areas_profissionais_categorias"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP CONSTRAINT "FK_e5b931a2f6d2e620c488506ee1f"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP CONSTRAINT "FK_8657ca058985377d01335633890"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "escolaridadeId"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "escolaridadeId" character varying`);
        await queryRunner.query(`ALTER TABLE "participante_dados" DROP COLUMN "setorId"`);
        await queryRunner.query(`ALTER TABLE "participante_dados" ADD "setorId" character varying`);
        await queryRunner.query(`DROP TABLE "participante_areas_profissionais_categorias"`);
        await queryRunner.query(`DROP TABLE "participante_escolaridade_categorias"`);
    }

}
