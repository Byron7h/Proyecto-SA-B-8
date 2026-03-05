/**
 * test-ms-production.js
 *
 * Script de pruebas para el microservicio ms-production.
 * Prueba todos los endpoints NATS de los modulos:
 * Formulas, Lotes, Ordenes y Logs.
 *
 * Requisitos para correrlo:
 *   1. NATS corriendo:          docker run -d -p 4222:4222 nats
 *   2. ms-production corriendo: npm run start:dev ms-production
 *   3. Correr este script:      node test-ms-production.js
 *
 */

const { connect, JSONCodec } = require('nats');

const jc = JSONCodec();
let nc;

// ─── UTILIDADES ──────────────────────────────────────────────────────────────

/**
 * NestJS con NATS serializa los mensajes en un formato especial.
 *
 * El subject que usa NestJS es el pattern serializado como JSON:
 *   '{"cmd":"create_formula"}'
 *
 * El body sigue este formato:
 *   { pattern: { cmd }, data: payload, id: "uuid-unico" }
 *
 * Esta funcion lo arma correctamente para que el microservicio
 * reconozca el mensaje igual que si viniera del API Gateway.
 */
async function send(cmd, payload = {}) {
  const subject = JSON.stringify({ cmd });

  const body = {
    pattern: { cmd },
    data: payload,
    id: Math.random().toString(36).substring(2),
  };

  const response = await nc.request(
    subject,
    jc.encode(body),
    { timeout: 5000 }
  );

  const decoded = jc.decode(response.data);

  // NestJS envuelve la respuesta: { response: ..., isDisposed: true }
  // Si hay error lo pone en: { err: '...mensaje...' }
  if (decoded.err) {
    throw new Error(
      typeof decoded.err === 'string' ? decoded.err : JSON.stringify(decoded.err)
    );
  }

  return decoded.response;
}

// Colores para la consola
const verde  = (msg) => `\x1b[32m[PASS] ${msg}\x1b[0m`;
const rojo   = (msg) => `\x1b[31m[FAIL] ${msg}\x1b[0m`;
const titulo = (msg) => `\x1b[36m\n--- ${msg} ---\x1b[0m`;

let passed = 0;
let failed = 0;

async function test(nombre, fn) {
  try {
    await fn();
    console.log(verde(nombre));
    passed++;
  } catch (err) {
    console.log(rojo(nombre));
    console.log(`       Motivo: ${err.message}`);
    failed++;
  }
}

// ─── TESTS DE FORMULAS ───────────────────────────────────────────────────────

async function testFormulas() {
  console.log(titulo('MODULO: FORMULAS'));

  let formulaCreada;

  await test('Crear formula correctamente', async () => {
    formulaCreada = await send('create_formula', {
      nombre: 'Amoxicilina 500mg',
      sigla: 'AMX',
      compuestos: ['Amoxicilina', 'Almidon de maiz', 'Estearato de magnesio'],
      estado: 'Activa',
    });

    if (!formulaCreada.id) throw new Error('No retorno ID');
    if (formulaCreada.nombre !== 'Amoxicilina 500mg') throw new Error('Nombre incorrecto');
    if (formulaCreada.estado !== 'Activa') throw new Error('Estado debe ser Activa');
    console.log(`       ID: ${formulaCreada.id} | Sigla: ${formulaCreada.sigla}`);
  });

  await test('Rechazar sigla duplicada', async () => {
    try {
      await send('create_formula', {
        nombre: 'Otra formula',
        sigla: 'AMX',
        compuestos: ['Algo'],
      });
      throw new Error('Debio rechazar la sigla duplicada');
    } catch (err) {
      if (err.message.includes('Debio rechazar')) throw err;
      // Si llego aqui, el microservicio rechazo correctamente
    }
  });

  await test('Listar todas las formulas', async () => {
    const formulas = await send('get_all_formulas');
    if (!Array.isArray(formulas)) throw new Error('Debe retornar un array');
    if (formulas.length === 0) throw new Error('Debe haber al menos 1 formula');
    console.log(`       Total: ${formulas.length}`);
  });

  await test('Listar solo formulas activas', async () => {
    const activas = await send('get_active_formulas');
    if (!Array.isArray(activas)) throw new Error('Debe retornar un array');
    const hayInactivas = activas.some(f => f.estado === 'Inactiva');
    if (hayInactivas) throw new Error('No debe incluir formulas inactivas');
    console.log(`       Activas: ${activas.length}`);
  });

  await test('Obtener formula por ID', async () => {
    if (!formulaCreada) throw new Error('No hay formula creada para buscar');
    const formula = await send('get_formula', { id: formulaCreada.id });
    if (formula.id !== formulaCreada.id) throw new Error('ID no coincide');
  });

  await test('Modificar formula', async () => {
    if (!formulaCreada) throw new Error('No hay formula para modificar');
    const actualizada = await send('update_formula', {
      id: formulaCreada.id,
      updateData: { nombre: 'Amoxicilina 500mg - Modificada' },
    });
    if (!actualizada.nombre.includes('Modificada')) throw new Error('No se modifico el nombre');
  });

  await test('Eliminar formula (soft delete -> Inactiva)', async () => {
    if (!formulaCreada) throw new Error('No hay formula para eliminar');
    const resultado = await send('delete_formula', { id: formulaCreada.id });
    if (!resultado.message) throw new Error('No retorno mensaje de confirmacion');

    // Verificar que quedo Inactiva en la BD
    const formula = await send('get_formula', { id: formulaCreada.id });
    if (formula.estado !== 'Inactiva') throw new Error('Debe quedar Inactiva, no eliminada');
    console.log(`       Estado final en BD: ${formula.estado}`);
  });

  // Crear una formula activa para usar en los tests de lotes
  formulaCreada = await send('create_formula', {
    nombre: 'Paracetamol 500mg',
    sigla: 'PCT',
    compuestos: ['Paracetamol', 'Celulosa microcristalina'],
  });

  return formulaCreada;
}

// ─── TESTS DE LOTES ──────────────────────────────────────────────────────────

async function testLotes(formulaActiva) {
  console.log(titulo('MODULO: LOTES'));

  let loteCreado;

  await test('Crear lote correctamente', async () => {
    loteCreado = await send('create_lote', {
      nombreProducto: 'Paracetamol 500mg Tabletas',
      fechaCaducidad: '2027-12-31',
      noOrden: 'PLN-01-2026',
      cantidad: 1000,
      tipo: 'Tableta',
      formulaId: formulaActiva.id,
    });

    if (!loteCreado.id) throw new Error('No retorno ID');
    if (!loteCreado.correlativo) throw new Error('Debe tener correlativo');
    if (loteCreado.estado !== 'Creado') throw new Error('Estado inicial debe ser Creado');

    // Verificar formato del correlativo: SIGLA-ID-ANNO
    const anno = new Date().getFullYear();
    const regex = new RegExp(`^PCT-\\d{2}-${anno}$`);
    if (!regex.test(loteCreado.correlativo)) {
      throw new Error(`Correlativo "${loteCreado.correlativo}" no cumple formato SIGLA-ID-ANNO`);
    }
    console.log(`       Correlativo: ${loteCreado.correlativo}`);
  });

  await test('Rechazar lote con formula inactiva', async () => {
    // Crear y desactivar una formula temporal
    const formulaTemp = await send('create_formula', {
      nombre: 'Formula Temporal Test',
      sigla: 'TMP',
      compuestos: ['Ingrediente temporal'],
    });
    await send('delete_formula', { id: formulaTemp.id });

    try {
      await send('create_lote', {
        nombreProducto: 'Producto Test',
        fechaCaducidad: '2027-01-01',
        cantidad: 100,
        tipo: 'Tableta',
        formulaId: formulaTemp.id,
      });
      throw new Error('Debio rechazar la formula inactiva');
    } catch (err) {
      if (err.message.includes('Debio rechazar')) throw err;
    }
  });

  await test('Listar lotes visibles (Creado, Modificado, Rechazado)', async () => {
    const lotes = await send('get_visible_lotes');
    if (!Array.isArray(lotes)) throw new Error('Debe retornar array');
    const hayFinalizados = lotes.some(l => l.estado === 'Finalizado');
    if (hayFinalizados) throw new Error('No debe mostrar lotes Finalizados en esta vista');
    console.log(`       Lotes visibles: ${lotes.length}`);
  });

  await test('Modificar lote (estado -> Modificado)', async () => {
    if (!loteCreado) throw new Error('No hay lote para modificar');
    const actualizado = await send('update_lote', {
      id: loteCreado.id,
      updateData: { cantidad: 2000 },
    });
    if (actualizado.estado !== 'Modificado') throw new Error('Estado debe cambiar a Modificado');
    if (actualizado.cantidad !== 2000) throw new Error('Cantidad no se actualizo');
  });

  await test('Finalizar lote (estado -> Finalizado)', async () => {
    if (!loteCreado) throw new Error('No hay lote para finalizar');
    const finalizado = await send('finalizar_lote', {
      id: loteCreado.id,
      dto: { comentario: 'Lote finalizado sin observaciones' },
    });
    if (finalizado.estado !== 'Finalizado') throw new Error('Estado debe ser Finalizado');
  });

  await test('Lote finalizado no aparece en lista visible', async () => {
    const visibles = await send('get_visible_lotes');
    const aparece = visibles.some(l => l.id === loteCreado?.id);
    if (aparece) throw new Error('Un lote Finalizado no debe aparecer en la lista visible');
  });

  await test('Buscar lotes por estado Finalizado (para ms-quality)', async () => {
    const finalizados = await send('get_lotes_by_estado', { estado: 'Finalizado' });
    if (!Array.isArray(finalizados)) throw new Error('Debe retornar array');
    const todosFinalizados = finalizados.every(l => l.estado === 'Finalizado');
    if (!todosFinalizados) throw new Error('Todos deben tener estado Finalizado');
    console.log(`       Lotes finalizados disponibles para ms-quality: ${finalizados.length}`);
  });

  return loteCreado;
}

// ─── TESTS DE ORDENES ────────────────────────────────────────────────────────

async function testOrdenes() {
  console.log(titulo('MODULO: ORDENES DE PRODUCCION'));

  let ordenEncontrada;

  await test('Recibir orden desde Planificacion (EventPattern)', async () => {
    // Los EventPattern usan publish, no request, porque no esperan respuesta
    const subject = 'orden_enviada_a_produccion';
    const body = {
      pattern: 'orden_enviada_a_produccion',
      data: {
        noOrden: 'PLN-TEST-2026',
        descripcion: 'Orden de prueba desde el script de tests',
        productoAProducir: 'Paracetamol 500mg',
        fechaLimite: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
    };

    nc.publish(subject, jc.encode(body));
    // Esperar a que el microservicio procese el evento
    await new Promise(r => setTimeout(r, 1000));
    console.log(`       Evento publicado. Esperando procesamiento...`);
  });

  await test('Listar ordenes para producir', async () => {
    const ordenes = await send('get_ordenes_produccion');
    if (!Array.isArray(ordenes)) throw new Error('Debe retornar array');
    console.log(`       Ordenes activas: ${ordenes.length}`);
    if (ordenes.length > 0) ordenEncontrada = ordenes[0];
  });

  await test('Iniciar orden (estado -> Produciendo)', async () => {
    if (!ordenEncontrada) {
      console.log('       Sin ordenes disponibles, saltando test...');
      return;
    }
    const iniciada = await send('iniciar_orden_produccion', {
      id: ordenEncontrada.id,
    });
    if (iniciada.estado !== 'Produciendo') throw new Error('Estado debe ser Produciendo');
  });

  await test('Finalizar orden (estado -> Finalizada)', async () => {
    if (!ordenEncontrada) {
      console.log('       Sin ordenes disponibles, saltando test...');
      return;
    }
    const finalizada = await send('finalizar_orden_produccion', {
      id: ordenEncontrada.id,
      noLote: 'PCT-01-2026',
      comentario: 'Produccion completada exitosamente',
    });
    if (finalizada.estado !== 'Finalizada') throw new Error('Estado debe ser Finalizada');
    if (!finalizada.noLote) throw new Error('Debe registrar el numero de lote');
    console.log(`       No. Lote registrado: ${finalizada.noLote}`);
  });
}

// ─── TESTS DE LOGS ───────────────────────────────────────────────────────────

async function testLogs() {
  console.log(titulo('MODULO: LOGS DE ACTIVIDAD'));

  await test('Obtener todos los logs de produccion', async () => {
    const logs = await send('get_logs_produccion');
    if (!Array.isArray(logs)) throw new Error('Debe retornar array');
    if (logs.length === 0) throw new Error('Deben existir logs de las acciones anteriores');
    console.log(`       Total de logs registrados: ${logs.length}`);
    console.log(`       Ultimo log: [${logs[0].modulo}] ${logs[0].accion}`);
  });

  await test('Filtrar logs por modulo FORMULAS', async () => {
    const logs = await send('get_logs_by_modulo', { modulo: 'FORMULAS' });
    if (!Array.isArray(logs)) throw new Error('Debe retornar array');
    const todosDeFormulas = logs.every(l => l.modulo === 'FORMULAS');
    if (!todosDeFormulas) throw new Error('Todos los logs deben ser del modulo FORMULAS');
    console.log(`       Logs de FORMULAS: ${logs.length}`);
  });

  await test('Filtrar logs por modulo LOTES', async () => {
    const logs = await send('get_logs_by_modulo', { modulo: 'LOTES' });
    if (!Array.isArray(logs)) throw new Error('Debe retornar array');
    console.log(`       Logs de LOTES: ${logs.length}`);
  });

  await test('Filtrar logs por modulo ORDENES', async () => {
    const logs = await send('get_logs_by_modulo', { modulo: 'ORDENES' });
    if (!Array.isArray(logs)) throw new Error('Debe retornar array');
    console.log(`       Logs de ORDENES: ${logs.length}`);
  });
}

// ─── RUNNER PRINCIPAL ────────────────────────────────────────────────────────

async function runTests() {
  console.log('\nIniciando pruebas de ms-production...\n');
  console.log('Conectando a NATS en nats://localhost:4222...');

  try {
    nc = await connect({ servers: 'nats://localhost:4222' });
    console.log('Conectado a NATS correctamente.');
  } catch (err) {
    console.log('No se pudo conectar a NATS.');
    console.log('Verifica que NATS este corriendo: docker run -d -p 4222:4222 nats');
    process.exit(1);
  }

  try {
    const formulaActiva = await testFormulas();
    await testLotes(formulaActiva);
    await testOrdenes();
    await testLogs();
  } catch (err) {
    console.log(`\nError inesperado durante las pruebas: ${err.message}`);
  }

  // Resumen final
  const total = passed + failed;
  console.log('\n' + '-'.repeat(50));
  console.log(`\nResultados: ${total} tests ejecutados`);
  console.log(`  Pasaron: ${passed}`);
  if (failed > 0) {
    console.log(`  Fallaron: ${failed}`);
  }
  console.log('');

  await nc.close();
  process.exit(failed > 0 ? 1 : 0);
}

runTests();