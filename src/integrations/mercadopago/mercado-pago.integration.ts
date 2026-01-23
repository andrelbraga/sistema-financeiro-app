/* eslint-disable @typescript-eslint/require-await */
import { Injectable, Logger } from '@nestjs/common';
import { Payment } from '../../payment/entities/payment.entity';

@Injectable()
export class MercadoPagoIntegration {
  private readonly logger = new Logger(MercadoPagoIntegration.name);

  async createPreference(payment: Payment): Promise<any> {
    this.logger.log(`Mock create preference for payment ${payment.id}`);
    return {
      reference_id: payment.id,
    };
  }

  async getPaymentInfo(_mpPaymentId: string): Promise<any> {
    this.logger.log(`Mock get payment info ${_mpPaymentId}`);
    return { id: _mpPaymentId, status: 'approved' };
  }
}
