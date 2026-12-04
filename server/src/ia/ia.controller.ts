import { Body, Controller, Post } from '@nestjs/common';
import { SugerirKeywordsDto } from './dto/sugerir-keywords.dto.js';
import { IaService } from './ia.service.js';

@Controller('ia')
export class IaController {
  constructor(private readonly ia: IaService) {}

  @Post('keywords')
  async keywords(@Body() dto: SugerirKeywordsDto): Promise<{ keywords: string[] }> {
    return { keywords: await this.ia.sugerirKeywords(dto.descripcion, dto.rubro) };
  }
}
