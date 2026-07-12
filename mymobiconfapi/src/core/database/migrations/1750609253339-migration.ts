import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1750609253339 implements MigrationInterface {
    name = 'Migration1750609253339'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "qrcode_sala" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "code" character varying NOT NULL, "salaId" uuid NOT NULL, CONSTRAINT "PK_b978aba985ba34adc0b1a109491" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "participantes_qrcodes_presencas" ("qrCodeSalaId" uuid NOT NULL, "participanteId" uuid NOT NULL, CONSTRAINT "PK_53ab3fdd700e23c9344797508f7" PRIMARY KEY ("qrCodeSalaId", "participanteId"))`);
        await queryRunner.query(`CREATE INDEX "IDX_1e8991245e0294d8e49b98884c" ON "participantes_qrcodes_presencas" ("qrCodeSalaId") `);
        await queryRunner.query(`CREATE INDEX "IDX_b5dc251efce5f0084c860e1bc3" ON "participantes_qrcodes_presencas" ("participanteId") `);
        await queryRunner.query(`ALTER TABLE "qrcode_sala" ADD CONSTRAINT "FK_f772b4fc6df760da027bcd1589f" FOREIGN KEY ("salaId") REFERENCES "endereco_evento_lugares"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "participantes_qrcodes_presencas" ADD CONSTRAINT "FK_1e8991245e0294d8e49b98884c4" FOREIGN KEY ("qrCodeSalaId") REFERENCES "qrcode_sala"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "participantes_qrcodes_presencas" ADD CONSTRAINT "FK_b5dc251efce5f0084c860e1bc3b" FOREIGN KEY ("participanteId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participantes_qrcodes_presencas" DROP CONSTRAINT "FK_b5dc251efce5f0084c860e1bc3b"`);
        await queryRunner.query(`ALTER TABLE "participantes_qrcodes_presencas" DROP CONSTRAINT "FK_1e8991245e0294d8e49b98884c4"`);
        await queryRunner.query(`ALTER TABLE "qrcode_sala" DROP CONSTRAINT "FK_f772b4fc6df760da027bcd1589f"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b5dc251efce5f0084c860e1bc3"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1e8991245e0294d8e49b98884c"`);
        await queryRunner.query(`DROP TABLE "participantes_qrcodes_presencas"`);
        await queryRunner.query(`DROP TABLE "qrcode_sala"`);
    }

}
