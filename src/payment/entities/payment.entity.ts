import { PaymentMethodEnum } from '@/payment/enums/payment-method.enum';
import { StatusEnum } from '@/payment/enums/status.enum';

export class Payment {
  id: string;
  cpf: string;
  description: string;
  amount: number;
  paymentMethod: PaymentMethodEnum;
  status: StatusEnum;
}
