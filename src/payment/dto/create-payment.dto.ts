import { PaymentMethodEnum } from '@/payment/enums/payment-method.enum';
import { StatusEnum } from '@/payment/enums/status.enum';
import { IsEnum, IsNumber, IsOptional, IsString, Matches, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePaymentDto {
  @IsString()
  @Matches(/^[0-9]{11}$/)
  cpf: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  amount: number;

  @IsString()
  description: string;

  @IsOptional()
  @IsEnum(StatusEnum)
  status?: StatusEnum;

  @IsEnum(PaymentMethodEnum)
  paymentMethod: PaymentMethodEnum;
}
