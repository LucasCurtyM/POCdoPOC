import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1775523584003 implements MigrationInterface {
    name = 'Migration1775523584003'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_estandes" ADD "site" character varying NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento_estandes" DROP COLUMN "site"`);
    }

}
