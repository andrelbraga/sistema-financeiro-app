import { Module } from '@nestjs/common';
import { MercadoPagoIntegration } from './mercadopago/mercado-pago.integration';

@Module({
  providers: [MercadoPagoIntegration],
  exports: [MercadoPagoIntegration],
})
export class IntegrationsModule {}
