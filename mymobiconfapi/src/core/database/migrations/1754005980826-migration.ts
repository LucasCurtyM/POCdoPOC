import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1754005980826 implements MigrationInterface {
    name = 'Migration1754005980826'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "participante_fcm_token" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying NOT NULL, "participanteId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "REL_7b9f61516936cc5aa8883d099c" UNIQUE ("participanteId"), CONSTRAINT "PK_4cbe1649ec5246865b0c25110a3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "participante_fcm_token" ADD CONSTRAINT "FK_7b9f61516936cc5aa8883d099c8" FOREIGN KEY ("participanteId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_fcm_token" DROP CONSTRAINT "FK_7b9f61516936cc5aa8883d099c8"`);
        await queryRunner.query(`DROP TABLE "participante_fcm_token"`);
    }

}
