import { MigrationInterface, QueryRunner } from "typeorm";

export class Migration1731251028497 implements MigrationInterface {
    name = 'Migration1731251028497'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "missao_participante" DROP CONSTRAINT "FK_9fbc26de57f38fa281bdd1754aa"`);
        await queryRunner.query(`ALTER TABLE "missao" DROP CONSTRAINT "FK_8e5b48e71743ca4aa3cf18e5cae"`);
        await queryRunner.query(`ALTER TABLE "missao_participante" ADD CONSTRAINT "FK_9fbc26de57f38fa281bdd1754aa" FOREIGN KEY ("missaoId") REFERENCES "missao"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "missao" ADD CONSTRAINT "FK_8e5b48e71743ca4aa3cf18e5cae" FOREIGN KEY ("gamificacaoId") REFERENCES "gamificacao"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "missao" DROP CONSTRAINT "FK_8e5b48e71743ca4aa3cf18e5cae"`);
        await queryRunner.query(`ALTER TABLE "missao_participante" DROP CONSTRAINT "FK_9fbc26de57f38fa281bdd1754aa"`);
        await queryRunner.query(`ALTER TABLE "missao" ADD CONSTRAINT "FK_8e5b48e71743ca4aa3cf18e5cae" FOREIGN KEY ("gamificacaoId") REFERENCES "gamificacao"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "missao_participante" ADD CONSTRAINT "FK_9fbc26de57f38fa281bdd1754aa" FOREIGN KEY ("missaoId") REFERENCES "missao"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
