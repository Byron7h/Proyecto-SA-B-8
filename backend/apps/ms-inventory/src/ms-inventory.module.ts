import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { Inventario } from './domain/entitites/inventario.entity';
import { PedidoDistribucion } from './domain/entitites/pedidoDistribucion.entity';
import { DetallePedido } from './domain/entitites/detallePedido.entity';
import { EstadoInventario } from './domain/entitites/estadoInventario.entity';
import { EstadoPedido } from './domain/entitites/estadoPedido.entity';
import { LogInventario } from './domain/entitites/logInventario.entity';
import { TipoProducto } from './domain/entitites/tipoProducto.entity';
import { DescuentoVolumen } from './domain/entitites/descuentoVolumen.entity';
import { CarritoEcommerce } from './domain/entitites/carritoEcommerce.entity';
import { CarritoItem } from './domain/entitites/carritoItem.entity';
import { InventarioService } from './services/inventario.service';
import { PedidosService } from './services/pedido.service';
import { LogsService } from './services/logs.service';
import { InventarioCronService } from './services/inventario-cron.service';
import { MsInventarioController } from './ms-inventory.controller';
import { DatabaseModule } from './database/database.module';
import { ConfigModule } from '@nestjs/config';
import { CatalogoService } from './services/catalogo.service';
import { CarritoService } from './services/carrito.service';
import { PrometheusModule } from '@willsoto/nestjs-prometheus';
import { PaymentsModule } from './payments/payments.module';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ObservabilityMetricsService } from './observability/observability-metrics.service';
import { ObservabilityInterceptor } from './observability/observability.interceptor';
import { EcommerceMetricsService } from './observability/ecommerce-metrics.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    ScheduleModule.forRoot(),
    // Expone metricas base de Node/Nest en /metrics para Prometheus.
    PrometheusModule.register({
      path: '/metrics',
      defaultMetrics: { enabled: true },
    }),
    ClientsModule.register([
      {
        name: 'NOTIFICATIONS_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [process.env.NATS_SERVERS ?? 'nats://localhost:4222'],
        },
      },
    ]),
    DatabaseModule,
    PaymentsModule,
    TypeOrmModule.forFeature([
      Inventario,
      PedidoDistribucion,
      DetallePedido,
      EstadoInventario,
      EstadoPedido,
      LogInventario,
      TipoProducto,
      DescuentoVolumen,
      CarritoEcommerce,
      CarritoItem,
    ]),
  ],
  controllers: [MsInventarioController],
  providers: [
    InventarioService,
    PedidosService,
    LogsService,
    InventarioCronService,
    CatalogoService,
    CarritoService,
    ObservabilityMetricsService,
    EcommerceMetricsService,
    {
      provide: APP_INTERCEPTOR,
      useClass: ObservabilityInterceptor,
    },
  ],
})
export class MsInventarioModule {}
