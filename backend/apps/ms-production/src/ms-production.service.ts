import { Injectable } from '@nestjs/common';

@Injectable()
export class MsProductionService {
  getHello(): string {
    return 'Hello World!';
  }
}
