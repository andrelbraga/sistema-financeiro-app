import {
  Controller,
  Get,
  Post,
  Body,
  Put,
  Param,
  Query,
  HttpCode,
} from '@nestjs/common';
import { PaymentService } from './payment.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { UpdatePaymentDto } from './dto/update-payment.dto';
import { ApiResponse } from '@nestjs/swagger';
import { Payment } from './entities/payment.entity';
import { WebhookMercadoPagoDto } from './dto/webhook-mercadopago.dto';

@Controller('payment')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post()
  create(@Body() createPaymentDto: CreatePaymentDto) {
    return this.paymentService.create(createPaymentDto);
  }

  @Get()
  findAll(
    @Query('cpf') cpf?: string,
    @Query('paymentMethod') paymentMethod?: string,
  ) {
    return this.paymentService.findAll({ cpf, paymentMethod });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.paymentService.findOne(+id);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() updatePaymentDto: UpdatePaymentDto) {
    return this.paymentService.update(+id, updatePaymentDto);
  }

  @Post('mercadopago/webhook')
  @HttpCode(200)
  async mercadopagoWebhook(@Body() body: WebhookMercadoPagoDto) {
    await this.paymentService.handleMercadoPagoWebhook(body);
    return { ok: true };
  }
}
