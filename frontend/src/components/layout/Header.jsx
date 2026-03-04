import { useLocation } from 'react-router-dom';
import './Header.css';

const PAGE_TITLES = {
  '/': 'Inicio',
  '/planificacion': 'Ordenes de planificacion',
  '/planificacion/nueva': 'Nueva orden',
  '/planificacion/en-produccion': 'Ordenes en produccion',
  '/planificacion/caducadas': 'Ordenes caducadas',
  '/planificacion/logs': 'Historial de actividad',
  '/inventario/lotes': 'Stock por lote',
  '/inventario/stock': 'Inventario general',
  '/inventario/bajo-stock': 'Productos con bajo stock',
  '/inventario/pedidos': 'Pedidos de distribucion',
  '/inventario/pedidos/nuevo': 'Nuevo pedido',
  '/inventario/logs': 'Historial de inventario',
};

function getTitle(pathname) {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];

  if (pathname.startsWith('/planificacion/') && pathname.includes('/editar')) {
    return 'Editar orden';
  }

  if (pathname.startsWith('/inventario/pedidos/') && pathname !== '/inventario/pedidos/nuevo') {
    return 'Detalle del pedido';
  }

  return 'PharmFlow';
}

export default function Header() {
  const { pathname } = useLocation();
  const title = getTitle(pathname);

  return (
    <header className="header">
      <h2 className="header-title">{title}</h2>
      <div className="header-right">
        <div className="header-user">
          <div className="header-avatar">U</div>
          <span>Usuario</span>
        </div>
      </div>
    </header>
  );
}
