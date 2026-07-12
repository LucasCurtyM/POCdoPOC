import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { spawn } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ExtractService { 
  private readonly logger = new Logger(ExtractService.name); 

  constructor() {}

  async extractDataWithAI(file: Express.Multer.File): Promise<any> { 
    const pythonScriptPath = path.join(process.cwd(),'ai_pipeline','main.py');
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

      pythonProcess.on('close', (code) => {
        try {
          fs.unlinkSync(file.path);
          this.logger.log(`Arquivo temporário deletado: ${file.path}`);
        } catch (err) {
          this.logger.error(`Falha ao deletar arquivo temporário: ${err.message}`);
        }

        if (code === 0 && jsonData) {
          this.logger.log('Script Python finalizado com sucesso. Retornando dados extraídos...');
          try {
            const extractedJson = JSON.parse(jsonData);
            resolve(extractedJson);
          } catch (error) {
            this.logger.error('Erro ao processar o JSON do script Python.', error.stack);
            reject(new InternalServerErrorException('O script de IA retornou um formato de dados inválido.'));
          }
        } else {
          this.logger.error(`Script Python falhou ou não retornou dados. Erro: ${errorData}`);
          reject(new InternalServerErrorException(`Erro no script de IA: ${errorData || 'O script não produziu uma saída.'}`));
        }
      });
    });
  }
}