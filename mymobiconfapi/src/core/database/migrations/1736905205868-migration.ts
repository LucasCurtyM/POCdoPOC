import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1736905205868 implements MigrationInterface {
    name = 'Migration1736905205868'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "tag" RENAME COLUMN "sigla" TO "descricao"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "tag" RENAME COLUMN "descricao" TO "sigla"`);
    }

}
