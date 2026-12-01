import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';

import { EmailService } from '../email.service';
import { TestEmailDto } from '../dto/test-email.dto';
import { ApiTags } from '@nestjs/swagger';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { Public } from '@/common/decorators/public.decorator';

@ApiTags('Email Test')
@Controller({
  path: 'dev/email',
  version: '1',
})
export class EmailTestController {
  constructor(private readonly emailService: EmailService) {}
  
  @Public()
  @Post('test')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage('Test email submitted successfully.')
  async testEmail(@Body() body: TestEmailDto) {
    await this.emailService.sendEmail({
      to: body.to,
      subject: 'Click Bike Service - Email Test',
      htmlContent: `
        <div style="font-family: Arial, sans-serif;">
          <h2>Click Bike Service</h2>
          <p>Brevo email integration is working successfully.</p>
          <p>This is a development test email.</p>
        </div>
      `,
      textContent:
        'Click Bike Service - Brevo email integration is working successfully.',
    });

    return null;
  }
}
