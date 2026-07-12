import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1727833935336 implements MigrationInterface {
    name = 'Migration1727833935336'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "numero_sorteio" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "numero" character varying NOT NULL, "participanteId" uuid NOT NULL, "gamificacaoId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_cccc093a5868bd853688ff899bc" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "numero_sorteado" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "numeroSorteioId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_2d2a1b64776464ae188f4fb506b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "numero_sorteio" ADD CONSTRAINT "FK_7b778fe5884aecfb4f15f8c1f33" FOREIGN KEY ("participanteId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "numero_sorteio" ADD CONSTRAINT "FK_c6eb5f71c20f59a73df1ab11f29" FOREIGN KEY ("gamificacaoId") REFERENCES "gamificacao"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "numero_sorteado" ADD CONSTRAINT "FK_3f76740ba0c4e8aec2a3f6a054a" FOREIGN KEY ("numeroSorteioId") REFERENCES "numero_sorteio"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "numero_sorteado" DROP CONSTRAINT "FK_3f76740ba0c4e8aec2a3f6a054a"`);
        await queryRunner.query(`ALTER TABLE "numero_sorteio" DROP CONSTRAINT "FK_c6eb5f71c20f59a73df1ab11f29"`);
        await queryRunner.query(`ALTER TABLE "numero_sorteio" DROP CONSTRAINT "FK_7b778fe5884aecfb4f15f8c1f33"`);
        await queryRunner.query(`DROP TABLE "numero_sorteado"`);
        await queryRunner.query(`DROP TABLE "numero_sorteio"`);
    }

}
