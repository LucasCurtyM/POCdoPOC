import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1764103893764 implements MigrationInterface {
    name = 'Migration1764103893764'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "galeria_imagem" ADD "s3Key" character varying`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem" ADD "fileName" character varying`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem" ADD "fileSize" integer`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem" ADD "mimeType" character varying`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem" DROP COLUMN "statusId"`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem" ADD "statusId" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem" ADD CONSTRAINT "FK_3679c7c0f7dedde349d9cbd22e0" FOREIGN KEY ("statusId") REFERENCES "galeria_imagem_status"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "galeria_imagem" DROP CONSTRAINT "FK_3679c7c0f7dedde349d9cbd22e0"`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem" DROP COLUMN "statusId"`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem" ADD "statusId" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem" DROP COLUMN "mimeType"`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem" DROP COLUMN "fileSize"`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem" DROP COLUMN "fileName"`);
        await queryRunner.query(`ALTER TABLE "galeria_imagem" DROP COLUMN "s3Key"`);
    }

}
