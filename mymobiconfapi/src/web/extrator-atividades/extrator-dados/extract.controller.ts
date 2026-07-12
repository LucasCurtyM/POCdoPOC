import {
    Controller,
    Post,
    UploadedFile,
    UseInterceptors,
    UseGuards,
  } from '@nestjs/common';
  import { FileInterceptor } from '@nestjs/platform-express';
  import { Express } from 'express';
  import { diskStorage } from 'multer';
  import { extname } from 'path';
  import {
    ApiBody,
    ApiConsumes,
    ApiOperation,
    ApiResponse,
    ApiTags,
    ApiBearerAuth,
  } from '@nestjs/swagger';
  import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
  import { GetUser } from 'src/core/decorators/user.decorator';
  import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
  import { ExtractService } from './extract.service'; 
  
  @ApiTags('WEB - POC Vitor')
  @Controller('extract')
  export class ExtractController {
    constructor(private readonly extractService: ExtractService) {} 
  
    @ApiOperation({
      summary: 'Extrai dados de atividades de um arquivo com IA', 
      description:
        'Recebe um arquivo de programação (PDF, Imagem, Planilha), o processa com um pipeline Python e retorna um JSON estruturado com as atividades extraídas, sem salvá-las.', // ALTERADO
    })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
      schema: {
        type: 'object',
        properties: {
          file: {
            type: 'string',
            format: 'binary',
            description: 'Arquivo de programação (.pdf, .png, .jpg, .xlsx, etc.)',
          },
        },
      },
    })
    @ApiResponse({ status: 201, description: 'JSON com as atividades extraídas.' })
    @ApiResponse({ status: 500, description: 'Erro interno na extração do arquivo.' })
    @ApiBearerAuth('access-token')
    @UseGuards(OrganizadorAuthGuard)
    @Post() 
    @UseInterceptors(
      FileInterceptor('file', {
        storage: diskStorage({
          destination: './uploads',
          filename: (req, file, cb) => {
            const randomName = Array(32).fill(null).map(() => Math.round(Math.random() * 16).toString(16)).join('');
            cb(null, `${randomName}${extname(file.originalname)}`);
          },
        }),
      }),
    )
    async extractDataFromFile( 
      @UploadedFile() file: Express.Multer.File,
      @GetUser() _organizador: ClienteOrganizadores,
    ) {
      console.log(
        `[ExtractController] Arquivo recebido: ${file.originalname} | Salvo em: ${file.path}`,
      );
      return this.extractService.extractDataWithAI(file); 
    }
  }