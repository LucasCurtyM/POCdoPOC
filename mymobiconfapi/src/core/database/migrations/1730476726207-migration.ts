import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1730476726207 implements MigrationInterface {
    name = 'Migration1730476726207'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "evento_patrocinadores_imagem" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "url" character varying NOT NULL, "content" bytea NOT NULL, "patrocinadorId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "createdBy" character varying NOT NULL, "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedBy" character varying NOT NULL, CONSTRAINT "REL_f7a620bdf6591328968990a3be" UNIQUE ("patrocinadorId"), CONSTRAINT "PK_c37f68d3f743adaafa4d61fd96e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" ADD CONSTRAINT "FK_f7a620bdf6591328968990a3be3" FOREIGN KEY ("patrocinadorId") REFERENCES "evento_patrocinadores"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" DROP CONSTRAINT "FK_f7a620bdf6591328968990a3be3"`);
        await queryRunner.query(`DROP TABLE "evento_patrocinadores_imagem"`);
    }

}
