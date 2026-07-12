import { Injectable } from '@nestjs/common';
import * as QRCode from 'qrcode';

@Injectable()
export class QrCodeService {
  async generateQRCode(qrCodeId: string): Promise<string> {
    return QRCode.toDataURL(qrCodeId);
  }
}