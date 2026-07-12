import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1769790366082 implements MigrationInterface {
    name = 'Migration1769790366082'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento" ALTER COLUMN "site" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "evento" ALTER COLUMN "sigla" DROP NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "evento" ALTER COLUMN "sigla" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "evento" ALTER COLUMN "site" SET NOT NULL`);
    }

}
