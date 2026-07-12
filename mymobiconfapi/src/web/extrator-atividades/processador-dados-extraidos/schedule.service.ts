import {
  Injectable,
  InternalServerErrorException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { AtividadeService } from '../../atividade/atividade.service';
import { ClienteOrganizadores } from '../../../core/entities/cliente/cliente-organizadores.entity';
import { CriarAtividadeDto } from '../../atividade/dto/criar-atividade.dto';
import { spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

@Injectable()
export class ScheduleService {
  private readonly logger = new Logger(ScheduleService.name);

  constructor(private readonly atividadeService: AtividadeService) {}

  async processScheduleWithAI(
    file: Express.Multer.File,
    organizador: ClienteOrganizadores
  ): Promise<any> {
    const pythonScriptPath = path.join(process.cwd(), 'ai_pipeline', 'main.py');
    this.logger.log(`Iniciando script Python em: ${pythonScriptPath}`);

    return new Promise((resolve, reject) => {
      const pythonProcess = spawn('python', [
        pythonScriptPath,
        file.path,
        file.originalname,
      ]);

      let jsonData = '';
      let errorData = '';

      pythonProcess.stdout.on('data', (data) => {
        jsonData += data.toString();
      });

      pythonProcess.stderr.on('data', (data) => {
        this.logger.error(`stderr from python: ${data.toString()}`);
        errorData += data.toString();
      });

      pythonProcess.on('close', async (code) => {
        try {
          fs.unlinkSync(file.path);
          this.logger.log(`Arquivo temporário deletado: ${file.path}`);
        } catch (err) {
          this.logger.error(
            `Falha ao deletar arquivo temporário: ${err.message}`
          );
        }

        if (code === 0 && jsonData) {
          this.logger.log(
            'Script Python finalizado com sucesso. Processando dados...'
          );
          try {
            const parsedData = JSON.parse(jsonData);

            if (!parsedData.atividades || !Array.isArray(parsedData.atividades)) {
              throw new Error('O JSON retornado não contém um array de atividades na chave "atividades".');
            }

            const atividadesJson: any[] = parsedData.atividades;

            this.logger.log(`Recebidas ${atividadesJson.length} atividades para criação.`);
            
            if (!Array.isArray(atividadesJson)) {
              throw new Error(
                'O resultado do script Python não é um array de atividades.'
              );
            }

            this.logger.log(
              `Recebidas ${atividadesJson.length} atividades para criação.`
            );

            const atividadesCriadas = [];
            const atividadesComErro = [];

            for (const atividadeDto of atividadesJson) {
              try {
                if (
                  typeof atividadeDto.tagIds === 'string' &&
                  atividadeDto.tagIds.length > 0
                ) {
                  atividadeDto.tagIds = atividadeDto.tagIds.split(',');
                } else {
                  atividadeDto.tagIds = [];
                }

                atividadeDto.organizadorId = organizador.id;
                atividadeDto.clienteId = organizador.clienteId;

                const dtoParaCriar: CriarAtividadeDto = atividadeDto;

                await this.atividadeService.createAtividade(
                  dtoParaCriar,
                  organizador
                );

                atividadesCriadas.push(dtoParaCriar.nome);
                this.logger.log(
                  `Atividade "${dtoParaCriar.nome}" criada com sucesso.`
                );

                await delay(200);
              } catch (error) {
                atividadesComErro.push({
                  nome: atividadeDto.nome,
                  erro: error.message || 'Erro desconhecido',
                });
                this.logger.error(
                  `Falha ao criar atividade "${atividadeDto.nome}": ${error.message}`
                );
              }
            }

            if (atividadesComErro.length > 0) {
              reject(
                new BadRequestException({
                  message: 'Algumas atividades não puderam ser criadas.',
                  sucessos: atividadesCriadas,
                  falhas: atividadesComErro,
                })
              );
            } else {
              this.logger.log('Todas as atividades foram criadas com sucesso.');
              resolve({
                message: `${atividadesCriadas.length} atividades foram criadas com sucesso a partir do arquivo.`,
              });
            }
          } catch (error) {
            this.logger.error(
              'Erro ao processar o JSON ou ao criar atividades.',
              error.stack
            );
            reject(
              new InternalServerErrorException(
                'Erro ao processar os dados e salvar as atividades.',
                error.message
              )
            );
          }
        } else {
          this.logger.error(
            `Script Python falhou ou não retornou dados. Erro: ${errorData}`
          );
          reject(
            new InternalServerErrorException(
              `Erro no script de IA: ${errorData || 'O script não produziu uma saída.'}`
            )
          );
        }
      });
    });
  }
}
