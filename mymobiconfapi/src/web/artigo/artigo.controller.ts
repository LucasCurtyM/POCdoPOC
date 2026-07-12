import { Controller, Post, UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ArtigoService } from './artigo.service';

@Controller('artigo')
export class ArtigoController {
  constructor(private readonly artigoService: ArtigoService) { }

  @Post('resumo-baseline')
  @UseInterceptors(FileInterceptor('file'))
  async gerarResumoBaseline(@UploadedFile() file: Express.Multer.File) {
    return this.artigoService.processarResumoBaseline(file);
  }

  @Post('resumo-padrao')
  @UseInterceptors(FileInterceptor('file'))
  async gerarResumoPadrao(@UploadedFile() file: Express.Multer.File) {
    return this.artigoService.processarResumoPadrao(file);
  }

  @Post('resumo-modificado')
  @UseInterceptors(FileInterceptor('file'))
  async gerarResumoModificado(@UploadedFile() file: Express.Multer.File) {
    return this.artigoService.processarResumoModificado(file);
  }

  @Post('resumo-baseline-detalhado')
  @UseInterceptors(FileInterceptor('file'))
  async gerarResumoBaselineDetalhado(@UploadedFile() file: Express.Multer.File) {
    return this.artigoService.processarResumoBaselineDetalhado(file);
  }
}
