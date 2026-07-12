import { FileInterceptor, FilesInterceptor } from "@nestjs/platform-express";
import { diskStorage, memoryStorage } from "multer";
import { extname } from "path";

const MAX_BYTES = 40 * Math.pow(1024, 2); //POC - PEIXOTO

function createDiskStorage(destinationPath: string)  {
    return diskStorage({
        destination: destinationPath,
        filename: (req, file, cb) => {
            const sufixo = `${Date.now()}-${Math.round(Math.random() * 1e9)}`
            const ext = extname(file.originalname);
            const nomeArquivo = `${file.originalname.split('.')[0]}-${sufixo}${ext}`;
            cb(null, nomeArquivo);
        },
    });
}

function generateImageInterceptor() {
    return FileInterceptor('imagem', {
        storage: memoryStorage(),
        fileFilter: (req, file, cb) => {
            if (!file.mimetype.match(/\/(jpg|jpeg|png|webp)$/)) {
                return cb(new Error("Somente são permitidos arquivos de imagem."), false);
            }
            cb(null, true);
        },
        limits: {
            fileSize: MAX_BYTES
        }
    });
}

function generateMultipleImagesInterceptor() {
    return FilesInterceptor('imagens', 10, {
        storage: memoryStorage(),
        fileFilter: (req, file, cb) => {
            if (!file.mimetype.match(/\/(jpg|jpeg|png|webp)$/)) {
                return cb(new Error("Somente são permitidos arquivos de imagem."), false);
            }
            cb(null, true);
        },
        limits: {
            files: 10,
            fileSize: MAX_BYTES
        }
    })
}

export const EventoImagemInterceptor = generateMultipleImagesInterceptor();
export const ParticipanteAvatarInterceptor = generateImageInterceptor();
export const PatrocinadorImagemInterceptor = generateImageInterceptor();
export const EstandeImagemInterceptor = generateImageInterceptor();