import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { newDb } from 'pg-mem';
import { MsInventarioController } from '../src/ms-inventory.controller';
import { InventarioService } from '../src/services/inventario.service';
import { CatalogoService } from '../src/services/catalogo.service';
import { CarritoService } from '../src/services/carrito.service';
import { PedidosService } from '../src/services/pedido.service';
import { LogsService } from '../src/services/logs.service';
import { Inventario } from '../src/domain/entitites/inventario.entity';
import { EstadoInventario } from '../src/domain/entitites/estadoInventario.entity';
import { TipoProducto } from '../src/domain/entitites/tipoProducto.entity';
import { DescuentoVolumen } from '../src/domain/entitites/descuentoVolumen.entity';
import { LogInventario } from '../src/domain/entitites/logInventario.entity';
import { PedidoDistribucion } from '../src/domain/entitites/pedidoDistribucion.entity';
import { DetallePedido } from '../src/domain/entitites/detallePedido.entity';
import { EstadoPedido } from '../src/domain/entitites/estadoPedido.entity';
import { CarritoEcommerce } from '../src/domain/entitites/carritoEcommerce.entity';
import { CarritoItem } from '../src/domain/entitites/carritoItem.entity';
import { EcommerceMetricsService } from '../src/observability/ecommerce-metrics.service';

/**
 * MS Inventario - Integración con Base de Datos Real (pg-mem)
 * Evalúa: Controlador + Servicio + Repositorio + BD (persist real)
 *
 * Operaciones probadas:
 * 1. Trasladar: crea inventario con estado "Disponible"
 * 2. Obtener lotes: retorna inventarios con estado "Disponible"
 * 3. Obtener stock: retorna inventarios con estados "Inventariado" o "Agotado"
 */
describe('Inventory integration DB', () => {
  let moduleRef: TestingModule;
  let controller: MsInventarioController;
  let dataSource: DataSource;
  let inventarioRepository: Repository<Inventario>;
  let estadoRepository: Repository<EstadoInventario>;
  let tipoProductoRepository: Repository<TipoProducto>;

  const logsServiceMock = {
    registrar: jest.fn(),
  };

  const notificationsClientMock = {
    send: jest.fn(),
    emit: jest.fn(),
  };

  const ecommerceMetricsServiceMock = {
    recordStockUpdate: jest.fn(),
    recordAvailabilityCheckDuration: jest.fn(),
  };

  beforeEach(async () => {
    const db = newDb({ autoCreateForeignKeyIndices: true });
    db.public.registerFunction({
      name: 'current_database',
      implementation: () => 'test',
    });
    db.public.registerFunction({
      name: 'version',
      implementation: () => 'PostgreSQL 16.0',
    });

    dataSource = await db.adapters.createTypeormDataSource({
      type: 'postgres',
      entities: [
        Inventario,
        EstadoInventario,
        TipoProducto,
        DescuentoVolumen,
        LogInventario,
        PedidoDistribucion,
        EstadoPedido,
        DetallePedido,
        CarritoEcommerce,
        CarritoItem,
      ],
      synchronize: true,
    });

    await dataSource.initialize();

    inventarioRepository = dataSource.getRepository(Inventario);
    estadoRepository = dataSource.getRepository(EstadoInventario);
    tipoProductoRepository = dataSource.getRepository(TipoProducto);

    // Crear estados de inventario
    await estadoRepository.save([
      { estado: 'Disponible' },
      { estado: 'Inventariado' },
      { estado: 'Agotado' },
      { estado: 'Vencido' },
    ]);

    // Crear tipos de producto
    await tipoProductoRepository.save([
      { codigo: 'TABLETA', nombre: 'Tableta', icono: 'pill', activo: true },
      {
        codigo: 'CAPSULA',
        nombre: 'Cápsula',
        icono: 'capsule',
        activo: true,
      },
      { codigo: 'JARABE', nombre: 'Jarabe', icono: 'bottle', activo: true },
      { codigo: 'OTRO', nombre: 'Otro', icono: 'box', activo: true },
    ]);

    moduleRef = await Test.createTestingModule({
      controllers: [MsInventarioController],
      providers: [
        InventarioService,
        CatalogoService,
        CarritoService,
        PedidosService,
        {
          provide: getRepositoryToken(Inventario),
          useValue: inventarioRepository,
        },
        {
          provide: getRepositoryToken(EstadoInventario),
          useValue: estadoRepository,
        },
        {
          provide: getRepositoryToken(TipoProducto),
          useValue: tipoProductoRepository,
        },
        {
          provide: getRepositoryToken(DescuentoVolumen),
          useValue: dataSource.getRepository(DescuentoVolumen),
        },
        {
          provide: getRepositoryToken(LogInventario),
          useValue: dataSource.getRepository(LogInventario),
        },
        {
          provide: getRepositoryToken(PedidoDistribucion),
          useValue: dataSource.getRepository(PedidoDistribucion),
        },
        {
          provide: getRepositoryToken(EstadoPedido),
          useValue: dataSource.getRepository(EstadoPedido),
        },
        {
          provide: getRepositoryToken(DetallePedido),
          useValue: dataSource.getRepository(DetallePedido),
        },
        {
          provide: getRepositoryToken(CarritoEcommerce),
          useValue: dataSource.getRepository(CarritoEcommerce),
        },
        {
          provide: getRepositoryToken(CarritoItem),
          useValue: dataSource.getRepository(CarritoItem),
        },
        {
          provide: LogsService,
          useValue: logsServiceMock,
        },
        {
          provide: 'NOTIFICATIONS_SERVICE',
          useValue: notificationsClientMock,
        },
        {
          provide: EcommerceMetricsService,
          useValue: ecommerceMetricsServiceMock,
        },
      ],
    }).compile();

    controller = moduleRef.get<MsInventarioController>(MsInventarioController);
    logsServiceMock.registrar.mockReset();
    ecommerceMetricsServiceMock.recordStockUpdate.mockReset();
    ecommerceMetricsServiceMock.recordAvailabilityCheckDuration.mockReset();
  });

  afterEach(async () => {
    if (moduleRef) {
      await moduleRef.close();
    }
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  // ═══════════════════════════════════════════════════════════
  // Test 1: Trasladar (create) - Crea inventario con estado "Disponible"
  // ═══════════════════════════════════════════════════════════
  it('trasladar: crea inventario y lo persiste en BD con estado Disponible', async () => {
    const fechaVencimiento = new Date();
    fechaVencimiento.setFullYear(fechaVencimiento.getFullYear() + 2);

    const created = await controller.trasladar({
      nombreProducto: 'Paracetamol 500mg',
      tipoProducto: 'TABLETA',
      cantidad: 100,
      unidad: 'caja',
      numeroLote: 'LOT-TEST-001',
      fechaVencimiento: fechaVencimiento.toISOString(),
      usuarioId: 5,
    });

    expect(created.id).toBeDefined();
    expect(created.nombre_producto).toBe('Paracetamol 500mg');
    expect(created.cantidad).toBe(100);

    // Verificar persistencia en BD
    const persisted = await inventarioRepository.findOne({
      where: { id: created.id },
      relations: ['estado', 'tipo_producto_ref'],
    });

    expect(persisted).not.toBeNull();
    expect(persisted?.estado.estado).toBe('Disponible');
    expect(persisted?.tipo_producto).toBe('TABLETA');
    expect(persisted?.numero_lote).toBe('LOT-TEST-001');
  });

  // ═══════════════════════════════════════════════════════════
  // Test 2: Trasladar (acumular) - Suma cantidad a lote existente
  // ═══════════════════════════════════════════════════════════
  it('trasladar: acumula cantidad cuando el mismo numeroLote ya existe', async () => {
    const fechaVencimiento = new Date();
    fechaVencimiento.setFullYear(fechaVencimiento.getFullYear() + 2);

    // Primer trasiego
    const first = await controller.trasladar({
      nombreProducto: 'Ibuprofeno 400mg',
      tipoProducto: 'TABLETA',
      cantidad: 50,
      unidad: 'caja',
      numeroLote: 'LOT-IBU-001',
      fechaVencimiento: fechaVencimiento.toISOString(),
      usuarioId: 5,
    });

    expect(first.cantidad).toBe(50);

    // Segundo trasiego del mismo lote
    const second = await controller.trasladar({
      nombreProducto: 'Ibuprofeno 400mg',
      tipoProducto: 'TABLETA',
      cantidad: 30,
      unidad: 'caja',
      numeroLote: 'LOT-IBU-001',
      fechaVencimiento: fechaVencimiento.toISOString(),
      usuarioId: 5,
    });

    // Debe ser el mismo ID
    expect(second.id).toBe(first.id);
    // Cantidad acumulada: 50 + 30 = 80
    expect(second.cantidad).toBe(80);

    // Verificar en BD
    const persisted = await inventarioRepository.findOne({
      where: { id: first.id },
      relations: ['estado'],
    });

    expect(persisted?.cantidad).toBe(80);
    expect(persisted?.estado.estado).toBe('Disponible');
  });

  // ═══════════════════════════════════════════════════════════
  // Test 3: ObtenerLotes - Retorna solo inventarios "Disponible"
  // ═══════════════════════════════════════════════════════════
  it('obtenerLotes: retorna solo inventarios con estado Disponible', async () => {
    const fechaVencimiento = new Date();
    fechaVencimiento.setFullYear(fechaVencimiento.getFullYear() + 2);

    // Crear inventario con estado "Disponible"
    await controller.trasladar({
      nombreProducto: 'Jarabe para tos',
      tipoProducto: 'JARABE',
      cantidad: 40,
      unidad: 'unidad',
      numeroLote: 'LOT-JAR-001',
      fechaVencimiento: fechaVencimiento.toISOString(),
      usuarioId: 5,
    });

    // Crear inventario con estado "Inventariado"
    const estadoInventariado = await estadoRepository.findOneBy({
      estado: 'Inventariado',
    });

    const tipoOtro = await tipoProductoRepository.findOneBy({
      codigo: 'OTRO',
    });

    await inventarioRepository.save({
      nombre_producto: 'Mascarillas',
      tipo_producto: 'OTRO',
      cantidad: 200,
      unidad: 'caja',
      numero_lote: 'LOT-MAS-001',
      fecha_vencimiento: fechaVencimiento,
      creado_por: 1,
      estado: estadoInventariado,
      tipo_producto_ref: tipoOtro,
    });

    // Obtener lotes
    const lotes = await controller.obtenerLotes();

    // Debe retornar solo el lote "Disponible"
    expect(lotes).toHaveLength(1);
    expect(lotes[0].nombre_producto).toBe('Jarabe para tos');
    expect(lotes[0].estado.estado).toBe('Disponible');
  });

  // ═══════════════════════════════════════════════════════════
  // Test 4: ObtenerStock - Retorna inventarios "Inventariado" y "Agotado"
  // ═══════════════════════════════════════════════════════════
  it('obtenerStock: retorna inventarios en estado Inventariado o Agotado', async () => {
    const fechaVencimiento = new Date();
    fechaVencimiento.setFullYear(fechaVencimiento.getFullYear() + 2);

    const estadoInventariado = await estadoRepository.findOneBy({
      estado: 'Inventariado',
    });
    const estadoAgotado = await estadoRepository.findOneBy({
      estado: 'Agotado',
    });
    const tipoTableta = await tipoProductoRepository.findOneBy({
      codigo: 'TABLETA',
    });

    // Crear inventario "Inventariado"
    await inventarioRepository.save({
      nombre_producto: 'Vitamina C',
      tipo_producto: 'TABLETA',
      cantidad: 150,
      unidad: 'frasco',
      numero_lote: 'LOT-VITC-001',
      fecha_vencimiento: fechaVencimiento,
      creado_por: 1,
      estado: estadoInventariado,
      tipo_producto_ref: tipoTableta,
    });

    // Crear inventario "Agotado"
    await inventarioRepository.save({
      nombre_producto: 'Amoxicilina',
      tipo_producto: 'TABLETA',
      cantidad: 0,
      unidad: 'caja',
      numero_lote: 'LOT-AMX-001',
      fecha_vencimiento: fechaVencimiento,
      creado_por: 1,
      estado: estadoAgotado,
      tipo_producto_ref: tipoTableta,
    });

    // Crear inventario "Disponible" (no debe aparecer)
    await controller.trasladar({
      nombreProducto: 'Lote pendiente',
      tipoProducto: 'TABLETA',
      cantidad: 50,
      unidad: 'caja',
      numeroLote: 'LOT-PEND-001',
      fechaVencimiento: fechaVencimiento.toISOString(),
      usuarioId: 1,
    });

    // Obtener stock
    const stock = await controller.obtenerStock();

    // Debe retornar 2: Inventariado + Agotado (sin contar Disponible)
    expect(stock).toHaveLength(2);

    const estados = stock.map((s) => s.estado.estado);
    expect(estados).toContain('Inventariado');
    expect(estados).toContain('Agotado');
    expect(estados).not.toContain('Disponible');
  });

  // ═══════════════════════════════════════════════════════════
  // Test 5: ObtenerBajoStock - Retorna productos con cantidad <= 100
  // ═══════════════════════════════════════════════════════════
  it('obtenerBajoStock: retorna inventarios Inventariados con cantidad <= 100', async () => {
    const fechaVencimiento = new Date();
    fechaVencimiento.setFullYear(fechaVencimiento.getFullYear() + 2);

    const estadoInventariado = await estadoRepository.findOneBy({
      estado: 'Inventariado',
    });
    const tipoCapsula = await tipoProductoRepository.findOneBy({
      codigo: 'CAPSULA',
    });

    // Crear inventario con bajo stock
    await inventarioRepository.save({
      nombre_producto: 'Complejo B',
      tipo_producto: 'CAPSULA',
      cantidad: 50,
      unidad: 'frasco',
      numero_lote: 'LOT-CB-001',
      fecha_vencimiento: fechaVencimiento,
      creado_por: 1,
      estado: estadoInventariado,
      tipo_producto_ref: tipoCapsula,
    });

    // Crear inventario con stock normal
    await inventarioRepository.save({
      nombre_producto: 'Antibiótico X',
      tipo_producto: 'CAPSULA',
      cantidad: 200,
      unidad: 'caja',
      numero_lote: 'LOT-ABX-001',
      fecha_vencimiento: fechaVencimiento,
      creado_por: 1,
      estado: estadoInventariado,
      tipo_producto_ref: tipoCapsula,
    });

    // Obtener bajo stock
    const bajoStock = await controller.obtenerBajoStock();

    // Debe retornar solo el de 50 unidades
    expect(bajoStock).toHaveLength(1);
    expect(bajoStock[0].nombre_producto).toBe('Complejo B');
    expect(bajoStock[0].cantidad).toBe(50);
  });
});