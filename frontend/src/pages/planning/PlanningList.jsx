import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { planningApi } from '../../api/planning';
import { useAuth } from '../../context/useAuth';
import { ROLE_NAME } from '../../constants/roles';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import '../../styles/pages.css';

export default function PlanningList() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isChief = user?.rol === ROLE_NAME.CHIEF_PLANNING || user?.rol === ROLE_NAME.ADMIN;
  const [ordenes, setOrdenes] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modal, setModal] = useState(null);

  const cargarOrdenes = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await planningApi.obtenerActivas();
      setOrdenes(data);
    } catch {
      setError('No se pudieron cargar las ordenes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarOrdenes();
  }, [cargarOrdenes]);

  const handleEnviarProduccion = async (id) => {
    try {
      await planningApi.enviarProduccion(id);
      setModal(null);
      cargarOrdenes();
    } catch {
      setError('Error al enviar a produccion');
      setModal(null);
    }
  };

  const handleModificar = async (id) => {
    try {
      await planningApi.iniciarModificacion(id);
      navigate(`/planificacion/${id}/editar`);
    } catch {
      setError('Error al iniciar modificacion');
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

  const getAcciones = (row) => {
    const estado = row.estado?.estado?.toLowerCase();

    if (estado === 'para_producir') {
      return null;
    }

    if (estado === 'modificando') {
      if (!isChief) return null;
      return (
        <div className="table-actions">
          <Button size="sm" variant="secondary" onClick={() => navigate(`/planificacion/${row.id}/editar`)}>
            Continuar edicion
          </Button>
        </div>
      );
    }

    if (!isChief) return null;

    return (
      <div className="table-actions">
        <Button size="sm" variant="secondary" onClick={() => handleModificar(row.id)}>
          Modificar
        </Button>
        <Button
          size="sm"
          variant="success"
          onClick={() =>
            setModal({
              title: 'Enviar a produccion',
              message: `Se enviara la orden ${row.numero_orden} a produccion.`,
              onConfirm: () => handleEnviarProduccion(row.id),
              variant: 'success',
            })
          }
        >
          Produccion
        </Button>
      </div>
    );
  };

  const columns = [
    { key: 'numero_orden', label: 'No. Orden' },
    { key: 'producto', label: 'Producto' },
    { key: 'cantidad', label: 'Cantidad' },
    {
      key: 'descripcion',
      label: 'Descripcion',
      render: (row) => (
        <span title={row.descripcion}>
          {row.descripcion?.length > 50 ? `${row.descripcion.slice(0, 50)}...` : row.descripcion || '--'}
        </span>
      ),
    },
    {
      key: 'estado',
      label: 'Estado',
      render: (row) => <Badge estado={row.estado?.estado} />,
    },
    {
      key: 'fecha_creacion',
      label: 'Creada',
      render: (row) => formatDate(row.fecha_creacion),
    },
    {
      key: 'fecha_vencimiento',
      label: 'Vencimiento',
      render: (row) => formatDate(row.fecha_vencimiento),
    },
    {
      key: 'acciones',
      label: 'Acciones',
      width: '200px',
      render: (row) => getAcciones(row),
    },
  ];

  // Filtrado de ordenes por número, producto o descripción
  const ordenesFiltradas = ordenes.filter((orden) => {
    const texto = search.toLowerCase();
    return (
      orden.numero_orden?.toLowerCase().includes(texto) ||
      orden.producto?.toLowerCase().includes(texto) ||
      orden.descripcion?.toLowerCase().includes(texto)
    );
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Ordenes de planificacion</h1>
          <p>Ordenes activas (creadas, en modificacion y en produccion)</p>
        </div>
        {isChief && (
          <Button onClick={() => navigate('/planificacion/nueva')}>Nueva orden</Button>
        )}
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

      {loading ? (
        <Loading message="Cargando ordenes..." />
      ) : (
        <DataTable
          columns={columns}
          data={ordenesFiltradas}
          emptyMessage="No hay ordenes activas"
        />
      )}

      {modal && (
        <Modal
          title={modal.title}
          onConfirm={modal.onConfirm}
          onCancel={() => setModal(null)}
          confirmText="Confirmar"
          confirmVariant={modal.variant}
        >
          {modal.message}
        </Modal>
      )}
    </div>
  );
}
