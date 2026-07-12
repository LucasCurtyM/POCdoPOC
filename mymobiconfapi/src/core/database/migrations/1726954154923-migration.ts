import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1726954154923 implements MigrationInterface {
    name = 'Migration1726954154923'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_acoes" ADD "checked" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_acoes" DROP COLUMN "checked"`);
    }

}
