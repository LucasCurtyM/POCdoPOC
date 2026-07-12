import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1755117478031 implements MigrationInterface {
    name = 'Migration1755117478031'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "cliente_organizadores_roles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "nome" character varying NOT NULL, CONSTRAINT "PK_1c2d9d6f7a21761ea41b82c7e2f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "cliente_organizadores" ADD "roleId" uuid`);
        await queryRunner.query(`ALTER TABLE "cliente_organizadores" ADD CONSTRAINT "FK_4e1a9018703f99cb6a07de664d2" FOREIGN KEY ("roleId") REFERENCES "cliente_organizadores_roles"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "cliente_organizadores" DROP CONSTRAINT "FK_4e1a9018703f99cb6a07de664d2"`);
        await queryRunner.query(`ALTER TABLE "cliente_organizadores" DROP COLUMN "roleId"`);
        await queryRunner.query(`DROP TABLE "cliente_organizadores_roles"`);
    }

}
