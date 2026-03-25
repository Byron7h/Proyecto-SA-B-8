import { useContext } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { CartContext } from '../../context/CartContext';
import { inventarioApi } from '../../api/inventario';
import './header.css';

const PAGE_TITLES = {
  '/dashboard': 'Inicio',
  '/perfil': 'Mi perfil',
  '/planificacion': 'Ordenes de planificacion',
  '/planificacion/nueva': 'Nueva orden',
  '/planificacion/en-produccion': 'Ordenes en produccion',
  '/planificacion/caducadas': 'Ordenes caducadas',
  '/planificacion/logs': 'Historial de actividad',
  '/catalogo': 'Catalogo de productos',
  '/ecommerce/catalogo': 'Catalogo de productos',
  '/ecommerce/carrito': 'Shopping cart',
  '/inventario/lotes': 'Stock por lote',
  '/inventario/stock': 'Inventario general',
  '/inventario/bajo-stock': 'Productos con bajo stock',
  '/inventario/pedidos': 'Pedidos de distribucion',
  '/inventario/pedidos/nuevo': 'Nuevo pedido',
  '/inventario/logs': 'Historial de inventario',
  '/calidad': 'Control de calidad',
  '/calidad/muestreo': 'Control de calidad',
  '/calidad/supervision': 'Muestreo - Supervisión',
  '/calidad/analisis': 'Muestreo - Análisis',
  '/calidad/logs': 'Historial de quality',
};

function getTitle(pathname) {
  if (PAGE_TITLES[pathname]) return PAGE_TITLES[pathname];

  if (pathname.startsWith('/planificacion/') && pathname.includes('/editar')) {
    return 'Editar orden';
  }

  if (pathname.startsWith('/inventario/pedidos/') && pathname !== '/inventario/pedidos/nuevo') {
    return 'Detalle del pedido';
  }

  return 'PHARM – USAC.SA';
}

export default function Header() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { cartCount, cartTotal, refreshCart } = useContext(CartContext);
  const title = getTitle(pathname);
  const username = user?.username || 'Usuario';
  const role = typeof user?.rol === 'string'
    ? user.rol
    : user?.rol?.name || 'SIN ROL';
  const initial = username.charAt(0).toUpperCase();
  
  const isEcommerceRoute = pathname.includes('/ecommerce') || pathname.includes('/catalogo');

  const handleLogout = async () => {
    const roleValue = String(role || '').toUpperCase();
    const puedeGestionarCarrito = roleValue === 'CLIENT' || roleValue === 'ADMIN';

    if (puedeGestionarCarrito && cartCount > 0) {
      const olvidar = window.confirm(
        'Tienes un carrito activo. Presiona Aceptar para olvidarlo al salir o Cancelar para conservarlo para la próxima sesión.',
      );

      if (olvidar) {
        try {
          await inventarioApi.olvidarCarrito();
        } catch {
          // Si falla el borrado remoto, igual permitimos cerrar sesión.
        }
      }
    }

    logout();
    await refreshCart();
    navigate('/catalogo');
  };

  return (
    <header className="header">
      <h2 className="header-title">{title}</h2>
      <div className="header-right">
        {isEcommerceRoute && (
          <Link to="/ecommerce/carrito" className="header-cart">
            <span className="cart-icon">🛒</span>
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            {cartTotal > 0 && <span className="cart-total">Q {cartTotal.toFixed(2)}</span>}
          </Link>
        )}
        <div className="header-user">
          <div className="header-avatar">{initial}</div>
          <div className="header-user-info">
            <span className="header-username">{username}</span>
            <span className="header-role">{role}</span>
          </div>
        </div>
        <button className="header-logout" type="button" onClick={handleLogout}>Salir</button>
      </div>
    </header>
  );
}
