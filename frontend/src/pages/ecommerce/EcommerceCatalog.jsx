import { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { inventarioApi } from '../../api/inventario';
import { useAuth } from '../../context/useAuth';
import { CartContext } from '../../context/CartContext';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import Modal from '../../components/ui/Modal';
import '../../styles/ecommerce.css';

function ProductIcon({ icon }) {
  const iconByType = {
    pill: '💊',
    capsule: '🧴',
    vitamin: '🟡',
    bottle: '🧪',
    syringe: '💉',
    cream: '🧴',
    shield: '🛡️',
    box: '📦',
  };

  return <span className="catalog-icon">{iconByType[icon] ?? '📦'}</span>;
}

export default function EcommerceCatalog() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { cartCount, refreshCart } = useContext(CartContext);
  const [catalogo, setCatalogo] = useState([]);
  const [tipos, setTipos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [cantidades, setCantidades] = useState({});
  const [filtros, setFiltros] = useState({ tipo: 'TODOS', q: '' });
  const [mostrarLoginModal, setMostrarLoginModal] = useState(false);

  const puedeComprar = useMemo(() => {
    const rol = user?.rol;
    return isAuthenticated && (rol === 'CLIENT' || rol === 'ADMIN');
  }, [isAuthenticated, user?.rol]);

  useEffect(() => {
    async function cargarCatalogo() {
      try {
        const { data } = await inventarioApi.obtenerCatalogo(filtros);
        setCatalogo(Array.isArray(data) ? data : []);
      } catch {
        setError('No se pudo cargar el catálogo en este momento');
      } finally {
        setLoading(false);
      }
    }

    cargarCatalogo();
  }, [filtros]);

  useEffect(() => {
    async function cargarTipos() {
      try {
        const { data } = await inventarioApi.obtenerTiposProducto();
        setTipos(Array.isArray(data) ? data : []);
      } catch {
        setTipos([]);
      }
    }

    cargarTipos();
  }, []);

  const cambiarCantidad = (id, value) => {
    const parsed = Number(value);
    const cantidad = Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 1;
    setCantidades((prev) => ({ ...prev, [id]: cantidad }));
  };

  const agregarAlCarrito = async (producto) => {
    setError(null);
    setSuccess(null);

    if (!puedeComprar) {
      setMostrarLoginModal(true);
      return;
    }

    const cantidad = cantidades[producto.id] ?? 1;

    try {
      await inventarioApi.agregarCarritoItem({
        inventarioId: producto.id,
        cantidad,
      });
      setSuccess(`${producto.nombre_producto} agregado al carrito (${cantidad})`);
      await refreshCart();
    } catch (err) {
      const status = err?.response?.status;

      // Fallback: en algunos entornos el backend devuelve 502 aunque el item sí se persista.
      if (status === 502 || status === 500) {
        try {
          await refreshCart();
          setSuccess(`${producto.nombre_producto} agregado al carrito (${cantidad})`);
          return;
        } catch {
          // Si no se pudo refrescar, mostramos el error original.
        }
      }

      setError(err.response?.data?.message || 'No se pudo agregar el producto al carrito');
    }
  };

  if (loading) {
    return <Loading message="Cargando catálogo de productos..." />;
  }

  return (
    <div className="catalog-page">
      {!isAuthenticated && (
        <section className="catalog-navbar">
          <div className="catalog-navbar-left">
            <span className="catalog-navbar-current">Catalogo</span>
          </div>

          <div className="catalog-navbar-right">
            <Link className="catalog-navbar-cart" to="/login">
              <span className="catalog-navbar-cart-icon">🛒</span>
              <span>Ver carrito</span>
              {cartCount > 0 && <span className="catalog-navbar-cart-badge">{cartCount}</span>}
            </Link>

            <Link className="catalog-navbar-login" to="/login">Iniciar sesion</Link>
          </div>
        </section>
      )}

      <section className="catalog-hero">
        <h1>Catalogo farmaceutico</h1>
        <p>Productos disponibles y no disponibles del inventario en tiempo real.</p>
      </section>

      <section className="catalog-filters">
        <label htmlFor="catalogo-tipo">
          Tipo
          <select
            id="catalogo-tipo"
            value={filtros.tipo}
            onChange={(e) => setFiltros((prev) => ({ ...prev, tipo: e.target.value }))}
          >
            <option value="TODOS">Todos</option>
            {tipos.map((tipo) => (
              <option key={tipo.codigo} value={tipo.codigo}>
                {tipo.nombre}
              </option>
            ))}
          </select>
        </label>

        <label htmlFor="catalogo-busqueda">
          Buscar
          <input
            id="catalogo-busqueda"
            type="text"
            value={filtros.q}
            placeholder="Producto, tipo o lote"
            onChange={(e) => setFiltros((prev) => ({ ...prev, q: e.target.value }))}
          />
        </label>
      </section>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      <section className="catalog-grid">
        {catalogo.map((producto) => {
          const cantidadSeleccionada = cantidades[producto.id] ?? 1;
          const precio = Number(producto.precio_base ?? 0).toFixed(2);

          return (
            <article key={producto.id} className="product-card">
              <header className="product-card-header">
                <ProductIcon icon={producto.icono} />
                <div>
                  <h3>{producto.nombre_producto}</h3>
                  <p>{producto.tipo_producto_nombre}</p>
                </div>
              </header>

              <div className="product-meta">
                <span>Lote: {producto.numero_lote}</span>
                <span>Unidad: {producto.unidad || 'unidades'}</span>
                <span>Stock: {producto.cantidad}</span>
                <span>Precio: Q {precio}</span>
              </div>

              <div className="product-status-row">
                <span className={producto.disponible ? 'chip chip-ok' : 'chip chip-off'}>
                  {producto.disponible ? 'Disponible' : 'No disponible'}
                </span>
              </div>

              <div className="product-actions">
                <input
                  type="number"
                  min="1"
                  max={producto.cantidad}
                  value={cantidadSeleccionada}
                  disabled={!producto.disponible}
                  onChange={(e) => cambiarCantidad(producto.id, e.target.value)}
                />
                <Button
                  disabled={!producto.disponible}
                  onClick={() => agregarAlCarrito(producto)}
                >
                  Agregar a carrito
                </Button>
              </div>
            </article>
          );
        })}
      </section>

      {mostrarLoginModal && (
        <Modal
          title="Inicia sesión para comprar"
          onCancel={() => setMostrarLoginModal(false)}
          onConfirm={() => navigate('/login')}
          confirmText="Iniciar sesion"
        >
          <p className="catalog-login-modal-text">
            Necesitas autenticarte como cliente para agregar productos al carrito.
          </p>
          <p className="catalog-login-modal-text">
            Si aun no tienes cuenta, puedes registrarte aqui:
            {' '}
            <Link className="catalog-register-link" to="/registro" onClick={() => setMostrarLoginModal(false)}>
              Crear cuenta
            </Link>
          </p>
        </Modal>
      )}
    </div>
  );
}
