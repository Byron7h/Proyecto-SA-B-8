import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { inventarioApi } from '../../api/inventario';
import { useAuth } from '../../context/useAuth';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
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
  const { isAuthenticated, user } = useAuth();
  const [catalogo, setCatalogo] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [cantidades, setCantidades] = useState({});

  const puedeComprar = useMemo(() => {
    const rol = user?.rol;
    return isAuthenticated && (rol === 'CLIENT' || rol === 'ADMIN');
  }, [isAuthenticated, user?.rol]);

  useEffect(() => {
    async function cargarCatalogo() {
      try {
        const { data } = await inventarioApi.obtenerCatalogo();
        setCatalogo(Array.isArray(data) ? data : []);
      } catch {
        setError('No se pudo cargar el catálogo en este momento');
      } finally {
        setLoading(false);
      }
    }

    cargarCatalogo();
  }, []);

  const cambiarCantidad = (id, value) => {
    const parsed = Number(value);
    const cantidad = Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 1;
    setCantidades((prev) => ({ ...prev, [id]: cantidad }));
  };

  const agregarAlCarrito = async (producto) => {
    setError(null);
    setSuccess(null);

    const cantidad = cantidades[producto.id] ?? 1;

    try {
      await inventarioApi.agregarCarritoItem({
        inventarioId: producto.id,
        cantidad,
      });
      setSuccess(`${producto.nombre_producto} agregado al carrito (${cantidad})`);
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo agregar el producto al carrito');
    }
  };

  if (loading) {
    return <Loading message="Cargando catálogo de productos..." />;
  }

  return (
    <div className="catalog-page">
      <section className="catalog-hero">
        <h1>Catálogo farmacéutico</h1>
        <p>Productos disponibles y no disponibles del inventario en tiempo real.</p>
        {puedeComprar ? (
          <Link className="catalog-hero-link" to="/ecommerce/carrito">Ir al carrito</Link>
        ) : (
          <Link className="catalog-hero-link" to="/login">Inicia sesión para comprar</Link>
        )}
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

              {puedeComprar && producto.disponible && (
                <div className="product-actions">
                  <input
                    type="number"
                    min="1"
                    max={producto.cantidad}
                    value={cantidadSeleccionada}
                    onChange={(e) => cambiarCantidad(producto.id, e.target.value)}
                  />
                  <Button onClick={() => agregarAlCarrito(producto)}>
                    Agregar
                  </Button>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}
