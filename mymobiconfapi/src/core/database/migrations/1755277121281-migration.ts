import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1755277121281 implements MigrationInterface {
    name = 'Migration1755277121281'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "tag" ADD "cor" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "tag" DROP COLUMN "cor"`);
    }

}
