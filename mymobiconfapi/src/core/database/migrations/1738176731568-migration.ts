import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1738176731568 implements MigrationInterface {
    name = 'Migration1738176731568'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "gamificacao" DROP COLUMN "tagId"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "gamificacao" ADD "tagId" character varying`);
    }

}
