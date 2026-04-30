import { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { inventarioApi } from '../../api/inventario';
import { CartContext } from '../../context/CartContext';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import '../../styles/ecommerce.css';

export default function EcommerceCart() {
  const navigate = useNavigate();
  const { refreshCart } = useContext(CartContext);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [carrito, setCarrito] = useState(null);
  const [checkoutForm, setCheckoutForm] = useState({
    nombre_cliente: '',
    nit_cliente: '',
    direccion_entrega: '',
  });

  const cargarCarrito = async () => {
    try {
      const { data } = await inventarioApi.obtenerCarrito();
      setCarrito(data);
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo cargar el carrito');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarCarrito();
  }, []);

  const items = carrito?.items ?? [];
  const resumen = useMemo(() => {
    return carrito?.resumen ?? {
      subtotal: 0,
      descuento_total: 0,
      total: 0,
    };
  }, [carrito]);

  const actualizarCantidad = async (itemId, cantidad) => {
    setError(null);
    try {
      await inventarioApi.actualizarCarritoItem(itemId, { cantidad: Number(cantidad) });
      await cargarCarrito();
      await refreshCart();
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo actualizar el ítem');
    }
  };

  const eliminarItem = async (itemId) => {
    setError(null);
    try {
      await inventarioApi.eliminarCarritoItem(itemId);
      await cargarCarrito();
      await refreshCart();
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo eliminar el ítem');
    }
  };

  const onCheckoutChange = (event) => {
    const { name, value } = event.target;
    setCheckoutForm((prev) => ({ ...prev, [name]: value }));
  };

  const checkout = async () => {
    if (!checkoutForm.nombre_cliente || !checkoutForm.nit_cliente || !checkoutForm.direccion_entrega) {
      setError('Completa nombre, NIT y dirección para finalizar la compra');
      return;
    }

    if (!carrito || !carrito.items || carrito.items.length === 0) {
      setError('El carrito está vacío');
      return;
    }

    setError(null);
    setSuccess(null);
    setProcessing(true);

    try {
      // Preparar datos del carrito para el pago
      const paymentCartData = {
        items: carrito.items,
        resumen: carrito.resumen,
        nombre_cliente: checkoutForm.nombre_cliente,
        nit_cliente: checkoutForm.nit_cliente,
        direccion_entrega: checkoutForm.direccion_entrega,
        cliente_email: localStorage.getItem('user_email') || '',
        pedido_id: `ORDER-${Date.now()}`,
      };

      // Guardar datos en sessionStorage para la página de pago
      sessionStorage.setItem('paymentCartData', JSON.stringify(paymentCartData));

      // Redirigir a la página de pago
      navigate('/payment');
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudo procesar el pedido');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return <Loading message="Cargando carrito..." />;
  }

  return (
    <div className="cart-page">
      <div className="page-header">
        <div>
          <h1>Shopping cart</h1>
          <p>Descuentos por volumen aplicados automáticamente.</p>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      {items.length === 0 ? (
        <div className="cart-empty">
          <h3>Tu carrito está vacío</h3>
          <Button onClick={() => navigate('/catalogo')}>Ver catálogo</Button>
        </div>
      ) : (
        <div className="cart-grid">
          <section className="cart-items">
            {items.map((item) => (
              <article key={item.id} className="cart-item-card">
                <div>
                  <h3>{item.inventario.nombre_producto}</h3>
                  <p>
                    Lote {item.inventario.numero_lote} | Stock: {item.inventario.stock_actual}
                  </p>
                  <p>
                    Q {Number(item.precio_unitario).toFixed(2)} x {item.cantidad} = Q{' '}
                    {Number(item.subtotal_sin_descuento).toFixed(2)}
                  </p>
                  <p className="discount-text">
                    Descuento: {Number(item.descuento_porcentaje).toFixed(2)}% | Total ítem: Q{' '}
                    {Number(item.subtotal).toFixed(2)}
                  </p>
                </div>

                <div className="cart-item-actions">
                  <input
                    type="number"
                    min="1"
                    max={item.inventario.stock_actual}
                    value={item.cantidad}
                    onChange={(e) => actualizarCantidad(item.id, e.target.value)}
                  />
                  <Button variant="danger" onClick={() => eliminarItem(item.id)}>
                    Quitar
                  </Button>
                </div>
              </article>
            ))}
          </section>

          <aside className="cart-summary">
            <h3>Resumen</h3>
            <div className="summary-row"><span>Subtotal</span><strong>Q {Number(resumen.subtotal).toFixed(2)}</strong></div>
            <div className="summary-row"><span>Descuento</span><strong>Q {Number(resumen.descuento_total).toFixed(2)}</strong></div>
            <div className="summary-row total"><span>Total</span><strong>Q {Number(resumen.total).toFixed(2)}</strong></div>

            <div className="checkout-form">
              <label htmlFor="nombre_cliente">Nombre</label>
              <input id="nombre_cliente" name="nombre_cliente" value={checkoutForm.nombre_cliente} onChange={onCheckoutChange} />

              <label htmlFor="nit_cliente">NIT</label>
              <input id="nit_cliente" name="nit_cliente" value={checkoutForm.nit_cliente} onChange={onCheckoutChange} />

              <label htmlFor="direccion_entrega">Dirección de entrega</label>
              <textarea id="direccion_entrega" name="direccion_entrega" value={checkoutForm.direccion_entrega} onChange={onCheckoutChange} />
            </div>

            <Button onClick={checkout} disabled={processing}>
              {processing ? 'Procesando...' : 'Ir a Pagar'}
            </Button>
          </aside>
        </div>
      )}
    </div>
  );
}
