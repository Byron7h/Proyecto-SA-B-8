import { useEffect, useState, useCallback } from 'react';
import { inventarioApi } from '../../api/inventario';
import { usersApi } from '../../api/users';
import { useAuth } from '../../context/useAuth';
import DataTable from '../../components/ui/DataTable';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import '../../styles/pages.css';

function resolveApiData(response) {
  return response?.data?.data ?? response?.data ?? {};
}

function cleanDisplayName(value) {
  if (!value) return '';
  return String(value)
    .replace(/\bN\/?A\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const ACCION_LABELS = {
  LOTE_TRASLADADO: 'Lote trasladado',
  LOTE_INVENTARIADO: 'Lote inventariado',
  LOTE_VENCIDO: 'Lote vencido',
    // ...ya existen logs de lote vencido, pero ahora se resaltarán en rojo
  STOCK_ACTUALIZADO: 'Stock actualizado',
  STOCK_DESCONTADO: 'Stock descontado',
  NOTIFICACION_BAJO_STOCK: 'Notificacion bajo stock',
  PEDIDO_CREADO: 'Pedido creado',
  PEDIDO_ENVIADO: 'Pedido enviado',
  PEDIDO_FINALIZADO: 'Pedido finalizado',
  CARRITO_ITEM_AGREGADO: 'Carrito: ítem agregado',
  CARRITO_ITEM_ACTUALIZADO: 'Carrito: ítem actualizado',
  CARRITO_ITEM_ELIMINADO: 'Carrito: ítem eliminado',
  CARRITO_OLVIDADO: 'Carrito olvidado',
  CARRITO_ABANDONADO: 'Carrito abandonado',
  CHECKOUT_ECOMMERCE_COMPLETADO: 'Checkout ecommerce completado',
};

const ACCION_OPTIONS = [
  { value: '', label: 'Todas las acciones' },
  { value: 'LOTE_TRASLADADO', label: 'Lote trasladado' },
  { value: 'LOTE_INVENTARIADO', label: 'Lote inventariado' },
  { value: 'LOTE_VENCIDO', label: 'Lote vencido' },
  { value: 'STOCK_ACTUALIZADO', label: 'Stock actualizado' },
  { value: 'STOCK_DESCONTADO', label: 'Stock descontado' },
  { value: 'NOTIFICACION_BAJO_STOCK', label: 'Notificacion bajo stock' },
  { value: 'PEDIDO_CREADO', label: 'Pedido creado' },
  { value: 'PEDIDO_ENVIADO', label: 'Pedido enviado' },
  { value: 'PEDIDO_FINALIZADO', label: 'Pedido finalizado' },
  { value: 'CARRITO_ITEM_AGREGADO', label: 'Carrito: ítem agregado' },
  { value: 'CARRITO_ITEM_ACTUALIZADO', label: 'Carrito: ítem actualizado' },
  { value: 'CARRITO_ITEM_ELIMINADO', label: 'Carrito: ítem eliminado' },
  { value: 'CARRITO_OLVIDADO', label: 'Carrito olvidado' },
  { value: 'CARRITO_ABANDONADO', label: 'Carrito abandonado' },
  { value: 'CHECKOUT_ECOMMERCE_COMPLETADO', label: 'Checkout ecommerce completado' },
];

export default function InventarioLogs() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [usuariosMap, setUsuariosMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [filtroUsuario, setFiltroUsuario] = useState('');
  const [filtroFechaInicio, setFiltroFechaInicio] = useState('');
  const [filtroFechaFin, setFiltroFechaFin] = useState('');
  const [filtroAccion, setFiltroAccion] = useState('');

  const cargar = useCallback(async (filtros = {}) => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await inventarioApi.obtenerLogs(filtros);
      setLogs(data);
    } catch {
      setError('No se pudieron cargar los logs');
    } finally {
      setLoading(false);
    }
  }, []);

  const cargarUsuarios = useCallback(async () => {
    try {
      const mapa = {};

      // 1) Opciones de usuarios (rápido para combos)
      const optionsResponse = await usersApi.listOptions();
      const optionsData = resolveApiData(optionsResponse);
      const opciones = Array.isArray(optionsData?.options) ? optionsData.options : [];

      opciones.forEach((opt) => {
        const id = Number(opt?.value);
        if (Number.isNaN(id)) return;
        const label = String(opt?.label || '').trim();
        // El backend devuelve algo como: "ID:6 - username"
        const rawNombre = label.includes(' - ') ? label.split(' - ').slice(1).join(' - ').trim() : label;
        const nombre = cleanDisplayName(rawNombre);
        mapa[id] = nombre || `Usuario ${id}`;
      });

      // 2) Fallback/complemento con listado de usuarios para cubrir casos faltantes
      try {
        const usersResponse = await usersApi.listUsers({ page: 1, limit: 100 });
        const usersData = resolveApiData(usersResponse);
        const users = Array.isArray(usersData?.users) ? usersData.users : [];

        users.forEach((u) => {
          const id = Number(u?.id);
          if (Number.isNaN(id)) return;
          const username = cleanDisplayName(u?.username);
          mapa[id] = username || mapa[id] || `Usuario ${id}`;
        });
      } catch {
        // Si falla listUsers, conservamos los nombres ya resueltos por listOptions
      }

      setUsuariosMap(mapa);
    } catch {
      setUsuariosMap({});
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    cargarUsuarios();
  }, [cargarUsuarios]);

  const aplicarFiltros = () => {
    const filtros = {};
    if (filtroUsuario.trim()) filtros.usuarioId = filtroUsuario.trim();
    if (filtroFechaInicio) filtros.fechaInicio = filtroFechaInicio;
    if (filtroFechaFin) filtros.fechaFin = filtroFechaFin;
    if (filtroAccion) filtros.accion = filtroAccion;
    cargar(filtros);
  };

  const limpiarFiltros = () => {
    setFiltroUsuario('');
    setFiltroFechaInicio('');
    setFiltroFechaFin('');
    setFiltroAccion('');
    cargar();
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '--';
    return new Date(dateStr).toLocaleDateString('es-GT', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const columns = [
    {
      key: 'fecha_registro',
      label: 'Fecha',
      render: (row) => formatDate(row.fecha_registro),
    },
    {
      key: 'entidad',
      label: 'Entidad',
      render: (row) =>
        row.inventario ? 'INVENTARIO'
        : row.pedido ? 'PEDIDO'
        : row.carrito ? 'CARRITO'
        : '--',
    },
    {
      key: 'entidad_id',
      label: 'ID',
      render: (row) => row.inventario?.id || row.pedido?.id || row.carrito?.id || '--',
    },
    {
      key: 'accion',
      label: 'Accion',
      render: (row) => ACCION_LABELS[row.accion] || row.accion,
    },
    {
      key: 'estado_anterior',
      label: 'Estado anterior',
      render: (row) => row.estado_anterior?.estado || '--',
    },
    {
      key: 'estado_nuevo',
      label: 'Estado nuevo',
      render: (row) => row.estado_nuevo?.estado || '--',
    },
    { key: 'comentario', label: 'Comentario' },
    {
      key: 'realizado_por',
      label: 'Usuario',
      render: (row) => {
        if (row.realizado_por === 0) return 'Sistema';
        const currentUserId = Number(user?.id);
        if (!Number.isNaN(currentUserId) && row.realizado_por === currentUserId) {
          const currentUsername = cleanDisplayName(user?.username);
          if (currentUsername) return currentUsername;
        }
        return usuariosMap[row.realizado_por] || row.realizado_por || '--';
      },
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Historial de inventario</h1>
          <p>Registro de todas las acciones sobre inventario y pedidos</p>
        </div>
      </div>

      <div className="logs-filters">
        <div className="logs-filters-row">
          <div className="filter-group">
            <label htmlFor="filtro-usuario-inv">Usuario (ID)</label>
            <input
              id="filtro-usuario-inv"
              type="number"
              placeholder="Ej: 1"
              value={filtroUsuario}
              onChange={(e) => setFiltroUsuario(e.target.value)}
              className="filter-input"
              min="1"
            />
          </div>

          <div className="filter-group">
            <label htmlFor="filtro-fecha-inicio-inv">Fecha inicio</label>
            <input
              id="filtro-fecha-inicio-inv"
              type="date"
              value={filtroFechaInicio}
              onChange={(e) => setFiltroFechaInicio(e.target.value)}
              className="filter-input"
            />
          </div>

          <div className="filter-group">
            <label htmlFor="filtro-fecha-fin-inv">Fecha fin</label>
            <input
              id="filtro-fecha-fin-inv"
              type="date"
              value={filtroFechaFin}
              onChange={(e) => setFiltroFechaFin(e.target.value)}
              className="filter-input"
            />
          </div>

          <div className="filter-group">
            <label htmlFor="filtro-accion-inv">Tipo de accion</label>
            <select
              id="filtro-accion-inv"
              value={filtroAccion}
              onChange={(e) => setFiltroAccion(e.target.value)}
              className="filter-input"
            >
              {ACCION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="logs-filters-actions">
          <Button onClick={aplicarFiltros} variant="primary">
            Filtrar
          </Button>
          <Button onClick={limpiarFiltros} variant="secondary">
            Limpiar
          </Button>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {loading ? (
        <Loading message="Cargando historial..." />
      ) : (
        <DataTable
          columns={columns}
          data={logs}
          emptyMessage="No hay registros de actividad"
        />
      )}
    </div>
  );
}
