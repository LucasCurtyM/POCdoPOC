import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1762979994359 implements MigrationInterface {
    name = 'Migration1762979994359'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_imagens" ADD "s3Key" character varying`);
        await queryRunner.query(`ALTER TABLE "evento_imagens" ADD "fileName" character varying`);
        await queryRunner.query(`ALTER TABLE "evento_imagens" ADD "fileSize" integer`);
        await queryRunner.query(`ALTER TABLE "evento_imagens" ADD "mimeType" character varying`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" ADD "s3Key" character varying`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" ADD "fileName" character varying`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" ADD "fileSize" integer`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" ADD "mimeType" character varying`);
        await queryRunner.query(`ALTER TABLE "evento_imagens" ALTER COLUMN "content" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" ALTER COLUMN "content" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" ALTER COLUMN "content" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "evento_imagens" ALTER COLUMN "content" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" DROP COLUMN "mimeType"`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" DROP COLUMN "fileSize"`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" DROP COLUMN "fileName"`);
        await queryRunner.query(`ALTER TABLE "evento_patrocinadores_imagem" DROP COLUMN "s3Key"`);
        await queryRunner.query(`ALTER TABLE "evento_imagens" DROP COLUMN "mimeType"`);
        await queryRunner.query(`ALTER TABLE "evento_imagens" DROP COLUMN "fileSize"`);
        await queryRunner.query(`ALTER TABLE "evento_imagens" DROP COLUMN "fileName"`);
        await queryRunner.query(`ALTER TABLE "evento_imagens" DROP COLUMN "s3Key"`);
    }

}
