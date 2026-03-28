import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { productionApi } from '../../api/production';
import DataTable from '../../components/ui/DataTable';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import '../../styles/pages.css';

export default function ProductionOrdenes() {
  const navigate = useNavigate();

  const [ordenes, setOrdenes] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [modalIniciar, setModalIniciar] = useState(null);
  const [modalFinalizar, setModalFinalizar] = useState(null);
  const [modalIniciarError, setModalIniciarError] = useState(null);
  const [modalFinalizarError, setModalFinalizarError] = useState(null);
  const [comentario, setComentario] = useState('');
  const [filtros, setFiltros] = useState({ q: '', estado: 'TODOS', estadoLote: 'TODOS' });
  const [filtrosAplicados, setFiltrosAplicados] = useState({ q: '', estado: 'TODOS', estadoLote: 'TODOS' });

  const cargar = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await productionApi.obtenerOrdenes();
      const ordenesArray = Array.isArray(response.data) ? response.data : response.data?.data || [];
      setOrdenes(ordenesArray);
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudieron cargar las ordenes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFiltrosAplicados(filtros);
    }, 250);

    return () => clearTimeout(timer);
  }, [filtros]);

  const handleIniciar = async (id) => {
    try {
      await productionApi.iniciarOrden(id);
      setModalIniciar(null);
      setModalIniciarError(null);
      setSuccess('Orden iniciada correctamente');
      cargar();
    } catch (err) {
      setModalIniciarError(err.response?.data?.message || 'Error al iniciar orden');
    }
  };

  const handleFinalizar = async (id) => {
    if (!comentario.trim()) {
      setModalFinalizarError('El comentario es obligatorio');
      return;
    }

    const ordenActual = ordenes.find((orden) => orden.id === id);
    if (!ordenActual?.noLote) {
      setModalFinalizarError('La orden no tiene lote asociado. Asigne un lote antes de finalizar.');
      return;
    }

    try {
      await productionApi.finalizarOrden({
        id,
        comentario: comentario.trim(),
      });
      setModalFinalizar(null);
      setModalFinalizarError(null);
      setComentario('');
      setSuccess('Orden finalizada correctamente');
      cargar();
    } catch (err) {
      setModalFinalizarError(err.response?.data?.message || 'Error al finalizar orden');
    }
  };

  const getEstado = (row) => row.estado || row.status || '--';
  const getEstadoLote = (row) => row.estadoLoteActual || row.estadoLote || '--';

  const canInitiar = (row) => getEstado(row) === 'Para producir';
  // Flujo unificado: primero iniciar, luego agregar lote
  // Solo aparece cuando ya está Produciendo y aún no tiene lote asociado
  const canAddLote = (row) => getEstado(row) === 'Produciendo' && !row.noLote;
  const canFinalize = (row) =>
    getEstado(row) === 'Produciendo' &&
    row.noLote &&
    getEstadoLote(row) === 'Aprobado';

  const formatDate = (dateStr) => {
    if (!dateStr) return '--';
    return new Date(dateStr).toLocaleDateString('es-GT', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const columns = [
    { key: 'id', label: 'ID', width: '72px' },
    {
      key: 'noOrden',
      label: 'No. Orden',
      width: '150px',
      render: (row) => row.noOrden || row.numeroOrden || '--',
    },
    {
      key: 'productoAProducir',
      label: 'Producto',
      width: '200px',
      render: (row) => row.productoAProducir || row.producto || '--',
    },
    {
      key: 'descripcion',
      label: 'Descripcion',
      width: '240px',
      render: (row) => row.descripcion || '--',
    },
    {
      key: 'estado',
      label: 'Estado',
      width: '130px',
      render: (row) => getEstado(row),
    },
    {
      key: 'noLote',
      label: 'Lote asociado',
      width: '155px',
      render: (row) => row.noLote || '--',
    },
    {
      key: 'estadoLoteActual',
      label: 'Estado lote',
      width: '140px',
      render: (row) => getEstadoLote(row),
    },
    {
      key: 'fechaLimite',
      label: 'Fecha limite',
      width: '135px',
      render: (row) => formatDate(row.fechaLimite || row.fecha_vencimiento),
    },
    {
      key: 'acciones',
      label: 'Acciones',
      width: '260px',
      render: (row) => (
        <div className="table-actions">
          {canInitiar(row) && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setModalIniciar({ id: row.id, orden: row.noOrden || row.numeroOrden });
                setModalIniciarError(null);
              }}
            >
              Iniciar orden
            </Button>
          )}

          {canAddLote(row) && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate(`/produccion/lotes?noOrden=${encodeURIComponent(row.noOrden || '')}`)}
            >
              Agregar lote
            </Button>
          )}

          {canFinalize(row) && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setModalFinalizar({ id: row.id, orden: row.noOrden || row.numeroOrden, noLote: row.noLote || '' });
                setComentario('');
                setModalFinalizarError(null);
              }}
            >
              Finalizar orden
            </Button>
          )}
        </div>
      ),
    },
  ];

  const ordenesFiltradas = useMemo(() => {
    const q = filtrosAplicados.q.trim().toLowerCase();
    return [...ordenes]
      .filter((orden) => {
        const estadoOrden = getEstado(orden);
        const estadoLote = getEstadoLote(orden);

        const coincideEstadoOrden =
          filtrosAplicados.estado === 'TODOS' ||
          String(estadoOrden || '').toLowerCase() === filtrosAplicados.estado.toLowerCase();

        const coincideEstadoLote =
          filtrosAplicados.estadoLote === 'TODOS' ||
          String(estadoLote || '').toLowerCase() === filtrosAplicados.estadoLote.toLowerCase();

        if (!coincideEstadoOrden || !coincideEstadoLote) return false;
        if (!q) return true;

        return [
          orden.noOrden,
          orden.numeroOrden,
          orden.productoAProducir,
          orden.producto,
          orden.descripcion,
          orden.noLote,
          estadoOrden,
          estadoLote,
        ]
          .map((value) => String(value || '').toLowerCase())
          .some((value) => value.includes(q));
      })
      .sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
  }, [ordenes, filtrosAplicados]);

  const handleFiltroChange = (e) => {
    const { name, value } = e.target;
    setFiltros((prev) => ({ ...prev, [name]: value }));
  };

  const handleBuscar = (e) => {
    e.preventDefault();
    setFiltrosAplicados(filtros);
  };

  const handleLimpiar = () => {
    const reset = { q: '', estado: 'TODOS', estadoLote: 'TODOS' };
    setFiltros(reset);
    setFiltrosAplicados(reset);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Ordenes para produccion</h1>
          <p>Gestion de ordenes con estado para producir</p>
        </div>
      </div>

      <div style={{ marginBottom: 16, maxWidth: 320 }}>
        <input
          type="text"
          className="filter-input"
          placeholder="Buscar por número, producto o descripción..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      <form className="logs-filters" onSubmit={handleBuscar}>
        <div className="logs-filters-row">
          <div className="filter-group">
            <label htmlFor="ordenes-estado">Estado de orden</label>
            <select
              id="ordenes-estado"
              name="estado"
              className="filter-input"
              value={filtros.estado}
              onChange={handleFiltroChange}
            >
              <option value="TODOS">Todos</option>
              <option value="Para producir">Para producir</option>
              <option value="Produciendo">Produciendo</option>
              <option value="Finalizada">Finalizada</option>
              <option value="Caducada">Caducada</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="ordenes-estado-lote">Estado asociado (lote)</label>
            <select
              id="ordenes-estado-lote"
              name="estadoLote"
              className="filter-input"
              value={filtros.estadoLote}
              onChange={handleFiltroChange}
            >
              <option value="TODOS">Todos</option>
              <option value="Aprobado">Aprobado</option>
              <option value="Analizando">Analizando</option>
              <option value="Finalizado">Finalizado</option>
              <option value="Rechazado">Rechazado</option>
              <option value="No encontrado">No encontrado</option>
              <option value="--">Sin lote</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="ordenes-busqueda">Buscar</label>
            <input
              id="ordenes-busqueda"
              name="q"
              className="filter-input"
              value={filtros.q}
              onChange={handleFiltroChange}
              placeholder="Orden, producto, descripcion o lote"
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
        <Loading message="Cargando ordenes..." />
      ) : (
        <DataTable columns={columns} data={ordenesFiltradas} emptyMessage="No hay ordenes para los filtros seleccionados" />
      )}

      {modalIniciar && (
        <Modal
          title="Iniciar orden"
          onConfirm={() => handleIniciar(modalIniciar.id)}
          onCancel={() => {
            setModalIniciar(null);
            setModalIniciarError(null);
          }}
          confirmText="Iniciar"
          confirmVariant="success"
        >
          {modalIniciarError && <Alert type="error">{modalIniciarError}</Alert>}
          Se iniciara la orden <strong>{modalIniciar.orden || `#${modalIniciar.id}`}</strong>.
        </Modal>
      )}

      {modalFinalizar && (
        <Modal
          title="Finalizar orden"
          onConfirm={() => handleFinalizar(modalFinalizar.id)}
          onCancel={() => {
            setModalFinalizar(null);
            setModalFinalizarError(null);
            setComentario('');
          }}
          confirmText="Finalizar"
          confirmVariant="primary"
        >
          {modalFinalizarError && <Alert type="error">{modalFinalizarError}</Alert>}
          <p style={{ marginBottom: '10px' }}>
            Finalizar orden <strong>{modalFinalizar.orden || `#${modalFinalizar.id}`}</strong>.
          </p>
          <div className="form-group">
            <label>No. lote asociado</label>
            <input value={modalFinalizar.noLote || '--'} readOnly />
          </div>
          <div className="form-group">
            <label htmlFor="comentarioOrden">Comentario (obligatorio)</label>
            <textarea
              id="comentarioOrden"
              value={comentario}
              onChange={(e) => setComentario(e.target.value)}
              placeholder="Comentario de finalizacion (obligatorio)"
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
