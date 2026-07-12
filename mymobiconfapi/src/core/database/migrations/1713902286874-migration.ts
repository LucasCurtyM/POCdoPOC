import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1713902286874 implements MigrationInterface {
    name = 'Migration1713902286874'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "endereco_evento" ADD "deletedAt" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "endereco_evento" DROP COLUMN "deletedAt"`);
    }

}
