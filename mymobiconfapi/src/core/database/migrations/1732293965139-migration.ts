import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1732293965139 implements MigrationInterface {
    name = 'Migration1732293965139'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_avatar" ADD "tipo" character varying NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "participante_avatar" DROP COLUMN "tipo"`);
    }

}
