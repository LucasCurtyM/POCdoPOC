import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1775525248472 implements MigrationInterface {
    name = 'Migration1775525248472'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "evento_estandes_datas" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "data" date NOT NULL, "estandeId" uuid NOT NULL, CONSTRAINT "PK_502249687921d547e6865101b66" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "evento_estandes_datas" ADD CONSTRAINT "FK_171bd1411ffcd7cfa67bba119b8" FOREIGN KEY ("estandeId") REFERENCES "evento_estandes"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_estandes_datas" DROP CONSTRAINT "FK_171bd1411ffcd7cfa67bba119b8"`);
        await queryRunner.query(`DROP TABLE "evento_estandes_datas"`);
    }

}
