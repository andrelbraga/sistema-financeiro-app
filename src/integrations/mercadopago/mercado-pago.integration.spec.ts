import { MercadoPagoIntegration } from './mercado-pago.integration';

describe('MercadoPagoIntegration (mock)', () => {
  let integration: MercadoPagoIntegration;

  beforeEach(() => {
    integration = new MercadoPagoIntegration();
  });

  it('creates a preference and returns expected shape', async () => {
    const payment = {
      id: 'test-id-1',
      description: 'Compra teste',
      amount: 123.45,
    } as any;

    const pref = await integration.createPreference(payment);

    expect(pref).toBeDefined();
    expect(pref).toHaveProperty('reference_id', payment.id);
  });

  it('returns mocked payment info', async () => {
    const mpId = 'mp_test_123';
    const info = await integration.getPaymentInfo(mpId);
    expect(info).toBeDefined();
    expect(info).toHaveProperty('id', mpId);
    expect(info).toHaveProperty('status');
  });
});
