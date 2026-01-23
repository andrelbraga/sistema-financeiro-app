import { PaymentMethodEnum } from '../enums/payment-method.enum';
import { StatusEnum } from '../enums/status.enum';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePaymentDto {
  @ApiProperty()
  @IsString()
  @Matches(/^[0-9]{11}$/)
  cpf: string;

  @ApiProperty()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  amount: number;

  @ApiProperty()
  @IsString()
  description: string;

  @ApiProperty({
    enum: StatusEnum,
    default: StatusEnum.PENDING,
  })
  @IsOptional()
  @IsEnum(StatusEnum)
  status?: StatusEnum = StatusEnum.PENDING;

  @ApiProperty({
    enum: PaymentMethodEnum,
  })
  @IsEnum(PaymentMethodEnum)
  paymentMethod: PaymentMethodEnum;
}
