import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1741306227000 implements MigrationInterface {
    name = 'Migration1741306227000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "token_recuperacao_senha_organizador" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "token" character varying(5) NOT NULL,
                "ativo" boolean NOT NULL,
                "organizadorId" uuid NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_token_recuperacao_senha_organizador" PRIMARY KEY ("id")
            )
        `);
        await queryRunner.query(`
            ALTER TABLE "token_recuperacao_senha_organizador"
            ADD CONSTRAINT "FK_token_recuperacao_organizador"
            FOREIGN KEY ("organizadorId")
            REFERENCES "cliente_organizadores"("id")
            ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "token_recuperacao_senha_organizador" DROP CONSTRAINT "FK_token_recuperacao_organizador"`);
        await queryRunner.query(`DROP TABLE "token_recuperacao_senha_organizador"`);
    }

}
