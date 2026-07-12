import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1750961111117 implements MigrationInterface {
    name = 'Migration1750961111117'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "qrcode_confirmacao_presenca" DROP COLUMN "code"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "qrcode_confirmacao_presenca" ADD "code" character varying NOT NULL`);
    }

}
