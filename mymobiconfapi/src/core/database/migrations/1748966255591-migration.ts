import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1748966255591 implements MigrationInterface {
    name = 'Migration1748966255591'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante" DROP CONSTRAINT "FK_2fbecf9da803e56d4f84e4306cd"`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores" DROP CONSTRAINT "FK_ae10501d3dd1bd3ae576782671f"`);
        await queryRunner.query(`ALTER TABLE "participante" DROP CONSTRAINT "UQ_2fbecf9da803e56d4f84e4306cd"`);
        await queryRunner.query(`ALTER TABLE "participante" DROP COLUMN "participanteAvatarId"`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores" DROP CONSTRAINT "UQ_ae10501d3dd1bd3ae576782671f"`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores" DROP COLUMN "patrocinadorImagemId"`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores" DROP COLUMN "imagem"`);
        await queryRunner.query(`ALTER TABLE "participante_avatar" ADD "participanteId" uuid`);
        await queryRunner.query(`ALTER TABLE "participante_avatar" ADD CONSTRAINT "UQ_6d5aea76b7939860d09445210d4" UNIQUE ("participanteId")`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" ADD "patrocinadorId" uuid`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" ADD CONSTRAINT "UQ_f7a620bdf6591328968990a3be3" UNIQUE ("patrocinadorId")`);
        await queryRunner.query(`ALTER TABLE "participante_avatar" ADD CONSTRAINT "FK_6d5aea76b7939860d09445210d4" FOREIGN KEY ("participanteId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" ADD CONSTRAINT "FK_f7a620bdf6591328968990a3be3" FOREIGN KEY ("patrocinadorId") REFERENCES "evento_patrocinadores"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" DROP CONSTRAINT "FK_f7a620bdf6591328968990a3be3"`);
        await queryRunner.query(`ALTER TABLE "participante_avatar" DROP CONSTRAINT "FK_6d5aea76b7939860d09445210d4"`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" DROP CONSTRAINT "UQ_f7a620bdf6591328968990a3be3"`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" DROP COLUMN "patrocinadorId"`);
        await queryRunner.query(`ALTER TABLE "participante_avatar" DROP CONSTRAINT "UQ_6d5aea76b7939860d09445210d4"`);
        await queryRunner.query(`ALTER TABLE "participante_avatar" DROP COLUMN "participanteId"`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores" ADD "imagem" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores" ADD "patrocinadorImagemId" uuid`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores" ADD CONSTRAINT "UQ_ae10501d3dd1bd3ae576782671f" UNIQUE ("patrocinadorImagemId")`);
        await queryRunner.query(`ALTER TABLE "participante" ADD "participanteAvatarId" uuid`);
        await queryRunner.query(`ALTER TABLE "participante" ADD CONSTRAINT "UQ_2fbecf9da803e56d4f84e4306cd" UNIQUE ("participanteAvatarId")`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores" ADD CONSTRAINT "FK_ae10501d3dd1bd3ae576782671f" FOREIGN KEY ("patrocinadorImagemId") REFERENCES "evento_patrocinadores_imagem"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "participante" ADD CONSTRAINT "FK_2fbecf9da803e56d4f84e4306cd" FOREIGN KEY ("participanteAvatarId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
