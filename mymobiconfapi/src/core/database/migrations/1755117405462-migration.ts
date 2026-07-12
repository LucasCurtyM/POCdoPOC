import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1755117405462 implements MigrationInterface {
    name = 'Migration1755117405462'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "cliente_organizadores" DROP COLUMN "organizadorMaster"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "cliente_organizadores" ADD "organizadorMaster" boolean NOT NULL DEFAULT true`);
    }

}
