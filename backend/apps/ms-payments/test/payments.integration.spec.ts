import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { PaymentsModule } from '../src/payments/payments.module';

describe('Payments Module (Integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [PaymentsModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /payments/create-session', () => {
    it('should create a payment session', async () => {
      const paymentData = {
        items: [
          {
            name: 'Test Product',
            price: 29.99,
            quantity: 1,
          },
        ],
        currency: 'USD',
        orderId: 'order-test-123',
        customerId: 'customer@test.com',
      };

      const response = await request(app.getHttpServer())
        .post('/payments/create-session')
        .send(paymentData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('url');
      expect(response.body.orderId).toBe('order-test-123');
    });

    it('should fail with empty items', async () => {
      const paymentData = {
        items: [],
        currency: 'USD',
        orderId: 'order-test-456',
      };

      await request(app.getHttpServer())
        .post('/payments/create-session')
        .send(paymentData)
        .expect(400);
    });
  });

  describe('GET /payments/status/:orderId', () => {
    it('should get payment status', async () => {
      const response = await request(app.getHttpServer())
        .get('/payments/status/order-test-123')
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('status');
      expect(response.body.orderId).toBe('order-test-123');
    });
  });
});
