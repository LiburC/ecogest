import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return 'EcoGest API funcionando. Documentación en /api';
  }
}
