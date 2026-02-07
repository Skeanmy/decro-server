import {
  Controller,
  Post,
  Req,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { extname } from 'path';
import type { Request } from 'express';

interface MulterFile {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  destination: string;
  filename: string;
  path: string;
  size: number;
}

const storage = {
  destination: './uploads',
  filename: (
    _req: Request,
    file: { originalname: string },
    cb: (err: Error | null, name: string) => void,
  ) => {
    const ext = extname(file.originalname) || '.jpg';
    const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}${ext}`;
    cb(null, name);
  },
};

@Controller('upload')
export class UploadController {
  @Post('image')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: require('multer').diskStorage(storage),
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
      fileFilter: (
        _req: Request,
        file: { mimetype: string },
        cb: (err: Error | null, accept: boolean) => void,
      ) => {
        const allowed = /image\/(jpeg|png|gif|webp)/.test(file.mimetype);
        if (!allowed) {
          return cb(new BadRequestException('仅支持图片 jpeg/png/gif/webp'), false);
        }
        cb(null, true);
      },
    }),
  )
  uploadImage(@UploadedFile() file: MulterFile | undefined, @Req() req: Request) {
    if (!file) throw new BadRequestException('请选择图片');
    const baseUrl = process.env.API_BASE_URL || `${req.protocol}://${req.get('host')}`;
    const url = `${baseUrl}/uploads/${file.filename}`;
    return { code: 0, data: { url } };
  }
}
