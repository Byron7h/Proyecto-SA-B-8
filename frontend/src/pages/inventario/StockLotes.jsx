import { useEffect, useState, useCallback } from 'react';
import { inventarioApi } from '../../api/inventario';
import { useAuth } from '../../context/useAuth';
import { ROLE_NAME } from '../../constants/roles';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import '../../styles/pages.css';

export default function StockLotes() {
  const { user } = useAuth();
  const isSupervisor = user?.rol === ROLE_NAME.SUPERVISOR_INVENTORY || user?.rol === ROLE_NAME.ADMIN;
  const [lotes, setLotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [modal, setModal] = useState(null);
  const [transferModal, setTransferModal] = useState(null);
  const [precio, setPrecio] = useState('');
  const [filtros, setFiltros] = useState({ q: '' });

  const cargar = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await inventarioApi.obtenerLotes(filtros);
      setLotes(data);
    } catch {
      setError('No se pudo cargar los lotes');
    } finally {
      setLoading(false);
    }
  }, [filtros]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const handleTrasladar = async (id, nombre, precio) => {
    if (!precio || isNaN(precio) || Number(precio) <= 0) {
      setError('Debe ingresar un precio base válido (> 0)');
      return;
    }
    try {
      await inventarioApi.trasladarLote(id, precio);
      setTransferModal(null);
      setPrecio('');
      setSuccess(`Lote "${nombre}" trasladado a inventario exitosamente`);
      setTimeout(() => setSuccess(null), 4000);
      cargar();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al trasladar lote');
      setTransferModal(null);
      setPrecio('');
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

  const columns = [
    { key: 'nombre_producto', label: 'Producto' },
    { key: 'tipo_producto', label: 'Tipo' },
    { key: 'numero_lote', label: 'No. Lote' },
    {
      key: 'cantidad',
      label: 'Cantidad',
      render: (row) => (
        <span>
          {row.cantidad} {row.unidad || ''}
        </span>
      ),
    },
    {
      key: 'estado',
      label: 'Estado',
      render: (row) => <Badge estado={row.estado?.estado} />,
    },
    {
      key: 'fecha_vencimiento',
      label: 'Vencimiento',
      render: (row) => formatDate(row.fecha_vencimiento),
    },
    {
      key: 'fecha_ingreso',
      label: 'Ingreso',
      render: (row) => formatDate(row.fecha_ingreso),
    },
    {
      key: 'acciones',
      label: 'Acciones',
      width: '200px',
      render: (row) => isSupervisor ? (
        <Button
          size="sm"
          variant="primary"
          onClick={() =>
            setTransferModal({
              id: row.id,
              nombre: row.nombre_producto,
              numero_lote: row.numero_lote,
              cantidad: row.cantidad,
              unidad: row.unidad,
            })
          }
        >
          Trasladar a inventario
        </Button>
      ) : null,
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Stock por lote</h1>
          <p>Lotes liberados pendientes de traslado a inventario</p>
        </div>
      </div>

      <section className="catalog-filters" style={{ marginBottom: '1.5rem' }}>
        <label htmlFor="lotes-busqueda">
          Buscar
          <input
            id="lotes-busqueda"
            type="text"
            value={filtros.q}
            placeholder="Producto o No. Lote"
            onChange={(e) => setFiltros((prev) => ({ ...prev, q: e.target.value }))}
          />
        </label>
      </section>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      {loading ? (
        <Loading message="Cargando lotes..." />
      ) : (
        <DataTable
          columns={columns}
          data={lotes}
          emptyMessage="No hay lotes pendientes de traslado"
        />
      )}

      {modal && (
        <Modal
          title={modal.title}
          onConfirm={modal.onConfirm}
          onCancel={() => setModal(null)}
          confirmText="Trasladar"
          confirmVariant={modal.variant}
        >
          <p>{modal.message}</p>
        </Modal>
      )}

      {transferModal && (
        <Modal
          title="Trasladar a inventario"
          onConfirm={() => handleTrasladar(transferModal.id, transferModal.nombre, precio)}
          onCancel={() => { setTransferModal(null); setPrecio(''); }}
          confirmText="Trasladar"
          confirmVariant="primary"
        >
          <p>¿Deseas trasladar el lote "{transferModal.numero_lote}" ({transferModal.nombre}, {transferModal.cantidad} {transferModal.unidad || 'unidades'}) al inventario?</p>
          <div style={{ marginTop: '1rem' }}>
            <label htmlFor="precio">Precio base del producto:</label>
            <input
              id="precio"
              type="number"
              step="0.01"
              value={precio}
              onChange={(e) => setPrecio(e.target.value)}
              placeholder="Ingrese el precio"
              style={{ width: '100%', padding: '0.5rem', marginTop: '0.5rem' }}
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
