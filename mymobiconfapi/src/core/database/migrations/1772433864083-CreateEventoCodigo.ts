import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateEventoCodigo1772433864083 implements MigrationInterface {
    name = 'CreateEventoCodigo1772433864083'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "evento_codigo" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "codigo" character varying(6) NOT NULL, "eventoId" uuid NOT NULL, CONSTRAINT "UQ_ff69a738bd991ada26aef1f63e6" UNIQUE ("codigo"), CONSTRAINT "REL_9686c1d901222c4b32bd7c9e9e" UNIQUE ("eventoId"), CONSTRAINT "PK_5330a8f346cb7a609c25c4b854d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "evento_codigo" ADD CONSTRAINT "FK_9686c1d901222c4b32bd7c9e9ec" FOREIGN KEY ("eventoId") REFERENCES "evento"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_codigo" DROP CONSTRAINT "FK_9686c1d901222c4b32bd7c9e9ec"`);
        await queryRunner.query(`DROP TABLE "evento_codigo"`);
    }

}
