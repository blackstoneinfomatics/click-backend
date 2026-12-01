
import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BrevoClient } from '@getbrevo/brevo';
import { SendEmailInput } from './interfaces/send-email.interface';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly brevo: BrevoClient;

  constructor(private readonly config: ConfigService) {
    this.brevo = new BrevoClient({
      apiKey: this.config.getOrThrow<string>('brevo.apiKey'),
      timeoutInSeconds: 15,
      maxRetries: 2,
    });
  }

  async sendEmail(data: SendEmailInput): Promise<void> {
    try {
      const response = await this.brevo.transactionalEmails.sendTransacEmail({
        sender: {
          name: this.config.getOrThrow<string>('brevo.senderName'),
          email: this.config.getOrThrow<string>('brevo.senderEmail'),
        },
        to: [{ email: data.to }],
        subject: data.subject,
        htmlContent: data.htmlContent,
        ...(data.textContent && {
          textContent: data.textContent,
        }),
      });

      this.logger.log(
        `Transactional email accepted. Message ID: ${response.messageId}`,
      );
    } catch (error) {
      this.logger.error(
        'Failed to send transactional email',
        error instanceof Error ? error.message : String(error),
      );

      throw new InternalServerErrorException(
        'Unable to send email. Please try again later.',
      );
    }
  }
}
