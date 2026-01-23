import { IsEnum, IsString } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';

export enum MercadoPagoStatusEnum {
  APPROVED = 'approved',
  PENDING = 'pending',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
  IN_PROCESS = 'in_process',
}

export class WebhookMercadoPagoDto {
  @ApiProperty()
  @IsString()
  reference_id: string;

  @ApiProperty({
    enum: MercadoPagoStatusEnum,
    default: MercadoPagoStatusEnum.PENDING,
  })
  @IsEnum(MercadoPagoStatusEnum)
  status: MercadoPagoStatusEnum = MercadoPagoStatusEnum.PENDING;
}
