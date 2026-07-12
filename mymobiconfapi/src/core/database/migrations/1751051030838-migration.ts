import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1751051030838 implements MigrationInterface {
    name = 'Migration1751051030838'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "qrcode_confirmacao_presenca" ADD "createdAt" TIMESTAMP NOT NULL DEFAULT now()`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "qrcode_confirmacao_presenca" DROP COLUMN "createdAt"`);
    }

}
