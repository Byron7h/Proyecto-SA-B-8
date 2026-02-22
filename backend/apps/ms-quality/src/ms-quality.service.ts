import { Injectable } from '@nestjs/common';

@Injectable()
export class MsQualityService {
  getHello(): string {
    return 'Hello World!';
  }
}
