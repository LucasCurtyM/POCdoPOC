import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1728310523480 implements MigrationInterface {
    name = 'Migration1728310523480'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "numero_sorteado" ADD "resgatado" boolean NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "numero_sorteado" DROP COLUMN "resgatado"`);
    }

}
