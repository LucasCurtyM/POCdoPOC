import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
  UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Express } from 'express';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiResponse,
  ApiTags,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { OrganizadorAuthGuard } from 'src/core/guards/organizador-auth.guard';
import { GetUser } from 'src/core/decorators/user.decorator';
import { ClienteOrganizadores } from 'src/core/entities/cliente/cliente-organizadores.entity';
import { ScheduleService } from './schedule.service';

@ApiTags('WEB - Kaio Jorge')
@Controller('schedule')
export class ScheduleController {
  constructor(private readonly scheduleService: ScheduleService) {}

  @ApiOperation({
    summary:
      'Processa um arquivo de programação (PDF/Imagem/HTML/Planilha) com IA',
    description:
      'Recebe um arquivo, o processa com um pipeline Python e retorna um JSON estruturado com as atividades do evento.',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description:
            'Arquivo de programação (.pdf, .png, .jpg, .html , .htm, .xlsx, .xls)',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'JSON com as atividades extraídas.',
  })
  @ApiResponse({
    status: 500,
    description: 'Erro interno no processamento do arquivo.',
  })
  @ApiBearerAuth('access-token')
  @UseGuards(OrganizadorAuthGuard)
  @Post('process')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, cb) => {
          const randomName = Array(32)
            .fill(null)
            .map(() => Math.round(Math.random() * 16).toString(16))
            .join('');
          cb(null, `${randomName}${extname(file.originalname)}`);
        },
      }),
    })
  )
  async processSchedule(
    @UploadedFile() file: Express.Multer.File,
    @GetUser() organizador: ClienteOrganizadores
  ) {
    console.log(
      `[Controller] Arquivo recebido: ${file.originalname} | Salvo em: ${file.path}`
    );

    return this.scheduleService.processScheduleWithAI(file, organizador);
  }
}
