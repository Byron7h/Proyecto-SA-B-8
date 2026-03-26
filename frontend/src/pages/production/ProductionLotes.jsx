import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { productionApi } from '../../api/production';
import { useAuth } from '../../context/useAuth';
import { ROLE_NAME } from '../../constants/roles';
import DataTable from '../../components/ui/DataTable';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import '../../styles/pages.css';

const INITIAL_FORM = {
  nombreProducto: '',
  fechaCaducidad: '',
  noOrden: '',
  cantidad: '',
  tipo: '',
  formulaId: '',
};

const TIPO_OPTIONS = ['Tableta', 'Capsula', 'Jarabe', 'Inyectable', 'Crema', 'Solucion', 'Gel', 'Otro'];

const getTodayISO = () => new Date().toISOString().split('T')[0];

export default function ProductionLotes() {
  const location = useLocation();
  const { user } = useAuth();
  const isSupervisor = user?.rol === ROLE_NAME.SUPERVISOR_PRODUCTION || user?.rol === ROLE_NAME.ADMIN;
  const [lotes, setLotes] = useState([]);
  const [formulas, setFormulas] = useState([]);
  const [ordenesDisponibles, setOrdenesDisponibles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [form, setForm] = useState(INITIAL_FORM);
  const [editId, setEditId] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [mostrarCrear, setMostrarCrear] = useState(true);
  const [filtros, setFiltros] = useState({ q: '', estado: 'TODOS' });
  const [filtrosAplicados, setFiltrosAplicados] = useState({ q: '', estado: 'TODOS' });

  const [modalEliminar, setModalEliminar] = useState(null);
  const [modalFinalizar, setModalFinalizar] = useState(null);
  const [comentarioFinalizar, setComentarioFinalizar] = useState('');
  const [modalFinalizarError, setModalFinalizarError] = useState(null);

  const aplicarDatosOrden = useCallback((noOrdenSeleccionado) => {
    if (!noOrdenSeleccionado) {
      return;
    }

    const orden = ordenesDisponibles.find(
      (item) => item.noOrden === noOrdenSeleccionado,
    );

    if (!orden) {
      return;
    }

    setForm((prev) => ({
      ...prev,
      noOrden: noOrdenSeleccionado,
      nombreProducto: orden.productoAProducir || prev.nombreProducto,
      cantidad:
        orden.cantidad !== undefined && orden.cantidad !== null
          ? String(orden.cantidad)
          : prev.cantidad,
    }));
  }, [ordenesDisponibles]);

  const cargarFormulas = useCallback(async () => {
    try {
      const { data } = await productionApi.obtenerFormulasActivas();
      setFormulas(Array.isArray(data) ? data : data?.data || []);
    } catch {
      setFormulas([]);
    }
  }, []);

  const cargarLotes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await productionApi.obtenerTodosLotes();
      setLotes(Array.isArray(data) ? data : data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudieron cargar los lotes');
    } finally {
      setLoading(false);
    }
  }, []);

  const cargarOrdenesDisponibles = useCallback(async () => {
    try {
      const { data } = await productionApi.obtenerOrdenesDisponiblesParaLote();
      setOrdenesDisponibles(Array.isArray(data) ? data : data?.data || []);
    } catch {
      setOrdenesDisponibles([]);
    }
  }, []);

  useEffect(() => {
    cargarFormulas();
    cargarLotes();
    cargarOrdenesDisponibles();
  }, [cargarFormulas, cargarLotes, cargarOrdenesDisponibles]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFiltrosAplicados(filtros);
    }, 250);

    return () => clearTimeout(timer);
  }, [filtros]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const noOrden = params.get('noOrden');
    if (noOrden && !editId) {
      aplicarDatosOrden(noOrden);
    }
  }, [location.search, editId, aplicarDatosOrden]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'noOrden' && !editId) {
      aplicarDatosOrden(value);
      return;
    }

    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.nombreProducto || !form.fechaCaducidad || !form.noOrden || !form.cantidad || !form.tipo) {
      setError('Nombre, fecha, no. orden, cantidad y tipo son obligatorios');
      return;
    }

    if (form.fechaCaducidad < getTodayISO()) {
      setError('La fecha de caducidad no puede ser anterior a hoy');
      return;
    }

    const payload = {
      nombreProducto: form.nombreProducto,
      fechaCaducidad: form.fechaCaducidad,
      noOrden: form.noOrden,
      cantidad: Number(form.cantidad),
      tipo: form.tipo,
      ...(form.formulaId ? { formulaId: Number(form.formulaId) } : {}),
    };

    try {
      setGuardando(true);
      if (editId) {
        await productionApi.actualizarLote(editId, payload);
        setSuccess('Lote actualizado correctamente');
      } else {
        if (!payload.formulaId) {
          setError('Para crear lote debes seleccionar formula');
          return;
        }
        await productionApi.crearLote(payload);
        setSuccess('Lote creado correctamente');
      }
      setFiltros({ q: '', estado: 'TODOS' });
      setFiltrosAplicados({ q: '', estado: 'TODOS' });
      resetForm();
      cargarLotes();
      cargarOrdenesDisponibles();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al guardar lote');
    } finally {
      setGuardando(false);
    }
  };

  const handleEditar = (lote) => {
    setMostrarCrear(true);
    setEditId(lote.id);
    setForm({
      nombreProducto: lote.nombreProducto || '',
      fechaCaducidad: lote.fechaCaducidad
        ? new Date(lote.fechaCaducidad).toISOString().split('T')[0]
        : '',
      noOrden: lote.noOrden || '',
      cantidad: lote.cantidad || '',
      tipo: lote.tipo || '',
      formulaId: lote.formulaId || '',
    });
    setError(null);
    setSuccess(null);
  };

  const handleEliminar = async (id) => {
    try {
      await productionApi.eliminarLote(id);
      setModalEliminar(null);
      setSuccess('Lote eliminado correctamente');
      if (editId === id) resetForm();
      cargarLotes();
      cargarOrdenesDisponibles();
    } catch (err) {
      setModalEliminar(null);
      setError(err.response?.data?.message || 'Error al eliminar lote');
    }
  };

  const canEditLote = (lote) => {
    const editableStates = ['Creado', 'Modificado'];
    return editableStates.includes(lote.estado);
  };

  const canFinalizeLote = (lote) => {
    const finalizableStates = ['Creado', 'Modificado'];
    return isSupervisor && finalizableStates.includes(lote.estado);
  };

  const canDeleteLote = (lote) => {
    const deletableStates = ['Creado', 'Modificado'];
    return isSupervisor && deletableStates.includes(lote.estado);
  };

  const handleFinalizar = async (id) => {
    try {
      const payload = comentarioFinalizar.trim()
        ? { comentario: comentarioFinalizar.trim() }
        : {};
      await productionApi.finalizarLote(id, payload);
      setModalFinalizar(null);
      setComentarioFinalizar('');
      setModalFinalizarError(null);
      setSuccess('Lote finalizado correctamente');
      cargarLotes();
      cargarOrdenesDisponibles();
    } catch (err) {
      setModalFinalizarError(err.response?.data?.message || 'Error al finalizar lote');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '--';
    return new Date(dateStr).toLocaleDateString('es-GT', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const isRejectedStatus = (value) => {
    if (!value) return false;
    const normalized = String(value).trim().toLowerCase();
    return normalized === 'rechazado' || normalized === 'rejected';
  };

  const estadoPublicoLote = (value) => {
    const normalized = String(value || '').trim().toLowerCase();

    if (normalized === 'creado' || normalized === 'modificado') return 'Creado';
    if (normalized === 'rechazado' || normalized === 'rejected') return 'Rechazado';
    if (normalized === 'aprobado' || normalized === 'liberado' || normalized === 'inventariado') return 'Aprobado';
    if (normalized === 'finalizado' || normalized === 'analizando' || normalized === 'pending' || normalized === 'pendiente') {
      return 'Finalizado';
    }

    return 'Finalizado';
  };

  const columns = [
    { key: 'id', label: 'ID' },
    { key: 'correlativo', label: 'Correlativo' },
    { key: 'nombreProducto', label: 'Producto' },
    { key: 'noOrden', label: 'No. Orden' },
    { key: 'cantidad', label: 'Cantidad' },
    { key: 'tipo', label: 'Tipo' },
    {
      key: 'estado',
      label: 'Estado',
      render: (row) => estadoPublicoLote(row.estado),
    },
    {
      key: 'fechaCaducidad',
      label: 'Caducidad',
      render: (row) => formatDate(row.fechaCaducidad),
    },
    {
      key: 'acciones',
      label: 'Acciones',
      width: '260px',
      render: (row) => {
        if (estadoPublicoLote(row.estado) !== 'Creado') {
          return '--';
        }

        return (
          <div className="table-actions">
            <Button size="sm" variant="secondary" onClick={() => handleEditar(row)}>
              Editar
            </Button>
            {isSupervisor && (
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  setModalFinalizar({ id: row.id, nombre: row.correlativo || row.nombreProducto });
                  setComentarioFinalizar('');
                }}
              >
                Finalizar
              </Button>
            )}
            <Button
              size="sm"
              variant="danger"
              onClick={() => setModalEliminar({ id: row.id, nombre: row.correlativo || row.nombreProducto })}
            >
              Eliminar
            </Button>
          </div>
        );
      },
    },
  ];

  const lotesFiltrados = useMemo(() => {
    const q = filtrosAplicados.q.trim().toLowerCase();
    return [...lotes]
      .filter((lote) => {
        const coincideEstado =
          filtrosAplicados.estado === 'TODOS' ||
          estadoPublicoLote(lote.estado) === filtrosAplicados.estado;

        if (!coincideEstado) return false;
        if (!q) return true;

        return [lote.correlativo, lote.nombreProducto, lote.noOrden, lote.tipo, lote.estado]
          .map((value) => String(value || '').toLowerCase())
          .some((value) => value.includes(q));
      })
      .sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
  }, [lotes, filtrosAplicados]);

  const handleFiltroChange = (e) => {
    const { name, value } = e.target;
    setFiltros((prev) => ({ ...prev, [name]: value }));
  };

  const handleBuscar = (e) => {
    e.preventDefault();
    setFiltrosAplicados(filtros);
  };

  const handleLimpiar = () => {
    setFiltros({ q: '', estado: 'TODOS' });
    setFiltrosAplicados({ q: '', estado: 'TODOS' });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Lotes de produccion</h1>
          <p>Crear, modificar, finalizar y eliminar lotes</p>
        </div>
        {isSupervisor && (
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button
              variant="primary"
              onClick={() => setMostrarCrear((prev) => !prev)}
            >
              {mostrarCrear ? 'Ocultar creacion de lote' : 'Crear nuevo lote'}
            </Button>
          </div>
        )}
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      {mostrarCrear && (
        <section style={{ marginBottom: '18px' }}>
          <h2 className="section-title">Crear lote</h2>
          <form className="page-form" onSubmit={handleSubmit} style={{ marginBottom: 0, maxWidth: '100%' }}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="nombreProducto">Nombre producto</label>
                <input id="nombreProducto" name="nombreProducto" value={form.nombreProducto} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label htmlFor="fechaCaducidad">Fecha caducidad</label>
                <input
                  id="fechaCaducidad"
                  name="fechaCaducidad"
                  type="date"
                  min={getTodayISO()}
                  value={form.fechaCaducidad}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label htmlFor="noOrden">No. orden</label>
                <input
                  id="noOrden"
                  name="noOrden"
                  value={form.noOrden}
                  onChange={handleChange}
                  list="ordenes-disponibles"
                  placeholder="Ej: PLN-01-2026"
                />
                <datalist id="ordenes-disponibles">
                  {ordenesDisponibles.map((orden) => (
                    <option key={orden.id} value={orden.noOrden}>
                      {orden.productoAProducir}
                    </option>
                  ))}
                </datalist>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="cantidad">Cantidad</label>
                <input id="cantidad" name="cantidad" type="number" min="1" value={form.cantidad} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label htmlFor="tipo">Tipo</label>
                <select id="tipo" name="tipo" value={form.tipo} onChange={handleChange}>
                  <option value="">Seleccionar tipo</option>
                  {TIPO_OPTIONS.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="formulaId">Formula activa</label>
                <select id="formulaId" name="formulaId" value={form.formulaId} onChange={handleChange}>
                  <option value="">Seleccionar formula</option>
                  {formulas.map((formula) => (
                    <option key={formula.id} value={formula.id}>
                      {formula.sigla} - {formula.nombre}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-actions">
              <Button type="submit" disabled={guardando}>
                {guardando ? 'Guardando...' : editId ? 'Guardar cambios' : 'Crear lote'}
              </Button>
              {editId && (
                <Button variant="secondary" onClick={resetForm}>
                  Cancelar edicion
                </Button>
              )}
            </div>
          </form>
        </section>
      )}

      <h2 className="section-title">Lotes creados</h2>

      <form className="logs-filters" onSubmit={handleBuscar}>
        <div className="logs-filters-row">
          <div className="filter-group">
            <label htmlFor="lotes-estado">Estado</label>
            <select
              id="lotes-estado"
              name="estado"
              className="filter-input"
              value={filtros.estado}
              onChange={handleFiltroChange}
            >
              <option value="TODOS">Todos</option>
              <option value="Creado">Creado</option>
              <option value="Finalizado">Finalizado</option>
              <option value="Aprobado">Aprobado</option>
              <option value="Rechazado">Rechazado</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="lotes-busqueda">Buscar</label>
            <input
              id="lotes-busqueda"
              name="q"
              className="filter-input"
              value={filtros.q}
              onChange={handleFiltroChange}
              placeholder="Correlativo, producto, orden o tipo"
            />
          </div>
        </div>

        <div className="logs-filters-actions">
          <Button type="submit">Buscar</Button>
          <Button type="button" variant="secondary" onClick={handleLimpiar}>
            Limpiar
          </Button>
        </div>
      </form>

      {loading ? (
        <Loading message="Cargando lotes..." />
      ) : (
        <DataTable columns={columns} data={lotesFiltrados} emptyMessage="No hay lotes para los filtros seleccionados" />
      )}

      {modalEliminar && (
        <Modal
          title="Eliminar lote"
          onConfirm={() => handleEliminar(modalEliminar.id)}
          onCancel={() => setModalEliminar(null)}
          confirmText="Confirmar"
          confirmVariant="danger"
        >
          Se eliminara el lote <strong>{modalEliminar.nombre}</strong>.
        </Modal>
      )}

      {modalFinalizar && (
        <Modal
          title="Finalizar lote"
          onConfirm={() => handleFinalizar(modalFinalizar.id)}
          onCancel={() => {
            setModalFinalizar(null);
            setComentarioFinalizar('');
            setModalFinalizarError(null);
          }}
          confirmText="Finalizar"
          confirmVariant="primary"
        >
          {modalFinalizarError && <Alert type="error">{modalFinalizarError}</Alert>}
          <p style={{ marginBottom: '10px' }}>
            Finalizar lote <strong>{modalFinalizar.nombre}</strong>.
          </p>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="comentarioFinalizar">Comentario (opcional)</label>
            <textarea
              id="comentarioFinalizar"
              value={comentarioFinalizar}
              onChange={(e) => setComentarioFinalizar(e.target.value)}
              placeholder="Comentario de finalizacion (opcional)"
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
