import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1732292638172 implements MigrationInterface {
    name = 'Migration1732292638172'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "token_recuperacao_senha" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token" character varying(5) NOT NULL, "ativo" boolean NOT NULL, "participanteId" uuid NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_e96e978ce6556f97b6c443ade58" UNIQUE ("token"), CONSTRAINT "PK_a4b8279dc2864b103934c2f9392" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "token_recuperacao_senha" ADD CONSTRAINT "FK_4290dc9901ae97739d5e64c071e" FOREIGN KEY ("participanteId") REFERENCES "participante"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "token_recuperacao_senha" DROP CONSTRAINT "FK_4290dc9901ae97739d5e64c071e"`);
        await queryRunner.query(`DROP TABLE "token_recuperacao_senha"`);
    }

}
