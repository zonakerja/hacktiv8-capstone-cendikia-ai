import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: 'Cendekia AI - Education Chatbot API',
      timestamp: new Date().toISOString(),
    };
  }
}
