import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { inventarioApi } from '../../api/inventario';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import Loading from '../../components/ui/Loading';
import '../../styles/pages.css';

export default function PedidoCreate() {
  const navigate = useNavigate();
  const [stock, setStock] = useState([]);
  const [loadingStock, setLoadingStock] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [form, setForm] = useState({
    cliente_id: '',
    nombre_cliente: '',
    nit_cliente: '',
    direccion_entrega: '',
  });

  const [detalles, setDetalles] = useState([
    { inventario_id: '', cantidad: '', precio_unitario: '' },
  ]);

  useEffect(() => {
    async function cargarStock() {
      try {
        const { data } = await inventarioApi.obtenerStock();
        setStock(data.filter((p) => p.cantidad > 0));
      } catch {
        setError('No se pudo cargar el inventario');
      } finally {
        setLoadingStock(false);
      }
    }
    cargarStock();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleDetalleChange = (index, field, value) => {
    setDetalles((prev) => {
      const copia = [...prev];
      copia[index] = { ...copia[index], [field]: value };
      return copia;
    });
  };

  const agregarDetalle = () => {
    setDetalles((prev) => [...prev, { inventario_id: '', cantidad: '', precio_unitario: '' }]);
  };

  const eliminarDetalle = (index) => {
    if (detalles.length === 1) return;
    setDetalles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!form.cliente_id || !form.nombre_cliente || !form.nit_cliente || !form.direccion_entrega) {
      setError('Todos los campos del cliente son requeridos');
      return;
    }

    for (let i = 0; i < detalles.length; i++) {
      const d = detalles[i];
      if (!d.inventario_id || !d.cantidad || !d.precio_unitario) {
        setError(`Complete todos los campos del detalle ${i + 1}`);
        return;
      }
      const producto = stock.find((p) => p.id === Number(d.inventario_id));
      if (producto && Number(d.cantidad) > producto.cantidad) {
        setError(`El detalle ${i + 1} solicita ${d.cantidad} unidades pero solo hay ${producto.cantidad} disponibles de "${producto.nombre_producto}"`);
        return;
      }
    }

    try {
      setLoading(true);
      await inventarioApi.crearPedido({
        cliente_id: Number(form.cliente_id),
        nombre_cliente: form.nombre_cliente,
        nit_cliente: form.nit_cliente,
        direccion_entrega: form.direccion_entrega,
        detalles: detalles.map((d) => ({
          inventario_id: Number(d.inventario_id),
          cantidad: Number(d.cantidad),
          precio_unitario: Number(d.precio_unitario),
        })),
      });
      navigate('/inventario/pedidos');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al crear el pedido');
    } finally {
      setLoading(false);
    }
  };

  if (loadingStock) return <Loading message="Cargando inventario..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Nuevo pedido de distribucion</h1>
          <p>Complete los datos del cliente y seleccione los productos</p>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <form className="page-form" style={{ maxWidth: '800px' }} onSubmit={handleSubmit}>
        <h3 style={{ marginBottom: '12px', fontSize: '1rem' }}>Datos del cliente</h3>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="cliente_id">ID Cliente</label>
            <input
              id="cliente_id"
              name="cliente_id"
              type="number"
              min="1"
              value={form.cliente_id}
              onChange={handleChange}
              placeholder="Ej: 1"
            />
          </div>
          <div className="form-group">
            <label htmlFor="nit_cliente">NIT</label>
            <input
              id="nit_cliente"
              name="nit_cliente"
              type="text"
              value={form.nit_cliente}
              onChange={handleChange}
              placeholder="Ej: 12345678-9"
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="nombre_cliente">Nombre del cliente</label>
          <input
            id="nombre_cliente"
            name="nombre_cliente"
            type="text"
            value={form.nombre_cliente}
            onChange={handleChange}
            placeholder="Nombre completo o razon social"
          />
        </div>

        <div className="form-group">
          <label htmlFor="direccion_entrega">Direccion de entrega</label>
          <textarea
            id="direccion_entrega"
            name="direccion_entrega"
            value={form.direccion_entrega}
            onChange={handleChange}
            placeholder="Direccion completa de entrega"
          />
        </div>

        <h3 style={{ marginBottom: '12px', marginTop: '20px', fontSize: '1rem' }}>Detalle del pedido</h3>

        {detalles.map((detalle, index) => (
          <div key={index} className="detalle-row">
            <div className="form-group">
              <label>Producto</label>
              <select
                value={detalle.inventario_id}
                onChange={(e) => handleDetalleChange(index, 'inventario_id', e.target.value)}
              >
                <option value="">Seleccionar producto</option>
                {stock.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre_producto} - Lote {p.numero_lote} (Stock: {p.cantidad})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Cantidad</label>
                <input
                  type="number"
                  min="1"
                  value={detalle.cantidad}
                  onChange={(e) => handleDetalleChange(index, 'cantidad', e.target.value)}
                  placeholder="0"
                />
              </div>
              <div className="form-group">
                <label>Precio unitario (Q)</label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={detalle.precio_unitario}
                  onChange={(e) => handleDetalleChange(index, 'precio_unitario', e.target.value)}
                  placeholder="0.00"
                />
              </div>
              <div className="form-group" style={{ alignSelf: 'end' }}>
                {detalles.length > 1 && (
                  <Button type="button" size="sm" variant="danger" onClick={() => eliminarDetalle(index)}>
                    Quitar
                  </Button>
                )}
              </div>
            </div>
          </div>
        ))}

        <div style={{ marginBottom: '16px' }}>
          <Button type="button" variant="secondary" size="sm" onClick={agregarDetalle}>
            Agregar producto
          </Button>
        </div>

        <div className="form-actions">
          <Button type="submit" disabled={loading}>
            {loading ? 'Creando...' : 'Crear pedido'}
          </Button>
          <Button variant="secondary" onClick={() => navigate('/inventario/pedidos')}>
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  );
}
