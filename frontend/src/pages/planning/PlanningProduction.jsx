import { useEffect, useState, useCallback } from 'react';
import { planningApi } from '../../api/planning';
import DataTable from '../../components/ui/DataTable';
import Badge from '../../components/ui/Badge';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import '../../styles/pages.css';

export default function PlanningProduction() {
  const [ordenes, setOrdenes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  const cargar = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await planningApi.obtenerEnProduccion();
      setOrdenes(data);
    } catch {
      setError('No se pudieron cargar las ordenes en produccion');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const formatDate = (dateStr) => {
    if (!dateStr) return '--';
    return new Date(dateStr).toLocaleDateString('es-GT', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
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
          <h1>Ordenes en produccion</h1>
          <p>Ordenes que fueron enviadas a produccion</p>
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

      {loading ? (
        <Loading message="Cargando ordenes..." />
      ) : (
        <DataTable
          columns={columns}
          data={ordenesFiltradas}
          emptyMessage="No hay ordenes en produccion"
        />
      )}
    </div>
  );
}
