import { Injectable, OnModuleInit } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { htmlToText } from 'html-to-text';
import { Cron, CronExpression } from '@nestjs/schedule';
import { subDays } from 'date-fns';
import { LessThan } from 'typeorm';
import { ParticipanteFCMToken } from 'src/core/entities/participante/participante-fcm-token.entity';

@Injectable()
export class FirebaseService implements OnModuleInit {
  onModuleInit() {
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
      });
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async handleLimpezaTokensFCM(): Promise<void> {
    const dataLimite = subDays(new Date(), 31);

    await ParticipanteFCMToken.delete({
      updatedAt: LessThan(dataLimite),
    });
  }

  async enviarNotificacaoParaDispositivos(
    tokens: string[],
    titulo: string,
    corpo: string
  ): Promise<void> {
    const body = htmlToText(corpo, {
      wordwrap: false,
    });

    const message: admin.messaging.MulticastMessage = {
      notification: {
        title: titulo,
        body: body,
      },
      tokens: tokens,
    };
    admin
      .messaging()
      .sendEachForMulticast(message)
      .catch(() => {});
  }
}
