import { Injectable, BadRequestException } from '@nestjs/common';
import { IaService } from 'src/core/modules/ia/ia.service';

@Injectable()
export class ArtigoService {
  constructor(private readonly iaService: IaService) {}

  private extractCommentsFromCsv(buffer: Buffer): string[] {
    try {
      const content = buffer.toString('utf-8');
      // Divide por linhas e remove linhas vazias e espaços em branco
      const lines = content.split(/\r?\n/).map(line => line.trim()).filter(line => line.length > 0);
      
      if (lines.length === 0) {
        throw new Error('O arquivo CSV parece não conter dados.');
      }
      
      // O cabeçalho foi removido manualmente nos arquivos, então usamos todas as linhas
      const comments = lines;
      
      // Como o CSV pode ter adicionado aspas por conta de vírgulas, removemos as aspas iniciais e finais
      return comments.map(c => {
        if (c.startsWith('"') && c.endsWith('"')) {
          return c.substring(1, c.length - 1);
        }
        return c;
      });
    } catch (error) {
      throw new BadRequestException('Erro ao processar o arquivo CSV: ' + error.message);
    }
  }

  async processarResumoBaseline(file: Express.Multer.File): Promise<any> {
    if (!file) {
      throw new BadRequestException('Nenhum arquivo enviado.');
    }
    
    const comments = this.extractCommentsFromCsv(file.buffer);
    const resumo = await this.iaService.gerarResumoArtigoBaseline(comments);
    
    return { resumo, total_analisados: comments.length };
  }

  async processarResumoPadrao(file: Express.Multer.File): Promise<any> {
    if (!file) {
      throw new BadRequestException('Nenhum arquivo enviado.');
    }
    
    const comments = this.extractCommentsFromCsv(file.buffer);
    const resumo = await this.iaService.gerarResumoArtigoPadrao(comments);
    
    return { resumo, total_analisados: comments.length };
  }

  async processarResumoModificado(file: Express.Multer.File): Promise<any> {
    if (!file) {
      throw new BadRequestException('Nenhum arquivo enviado.');
    }
    
    const comments = this.extractCommentsFromCsv(file.buffer);
    const resumo = await this.iaService.gerarResumoArtigoModificado(comments);
    
    return { resumo, total_analisados: comments.length };
  }

  async processarResumoBaselineDetalhado(file: Express.Multer.File): Promise<any> {
    if (!file) {
      throw new BadRequestException('Nenhum arquivo enviado.');
    }
    
    const comments = this.extractCommentsFromCsv(file.buffer);
    const resumo = await this.iaService.gerarResumoArtigoBaselineDetalhado(comments);
    
    return { resumo, total_analisados: comments.length };
  }
}
