import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { planningApi } from '../../api/planning';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import '../../styles/pages.css';

const INITIAL_STATE = {
  descripcion: '',
  producto: '',
  cantidad: '',
  fecha_vencimiento: '',
};

export default function PlanningCreate() {
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL_STATE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!form.producto || !form.cantidad || !form.fecha_vencimiento) {
      setError('Producto, cantidad y fecha de vencimiento son requeridos');
      return;
    }

    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const fechaSeleccionada = new Date(form.fecha_vencimiento + 'T00:00:00');
    if (fechaSeleccionada <= hoy) {
      setError('La fecha de vencimiento debe ser al menos el día de mañana');
      return;
    }

    try {
      setLoading(true);
      await planningApi.crear({
        ...form,
        cantidad: Number(form.cantidad),
      });
      navigate('/planificacion');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al crear la orden');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Nueva orden de planificacion</h1>
          <p>Complete los datos para crear una nueva orden</p>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <form className="page-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="producto">Producto</label>
          <input
            id="producto"
            name="producto"
            type="text"
            value={form.producto}
            onChange={handleChange}
            placeholder="Nombre del producto"
          />
        </div>

        <div className="form-group">
          <label htmlFor="descripcion">Descripcion</label>
          <textarea
            id="descripcion"
            name="descripcion"
            value={form.descripcion}
            onChange={handleChange}
            placeholder="Descripcion de la orden (opcional)"
          />
        </div>

        <div className="form-group">
          <label htmlFor="cantidad">Cantidad</label>
          <input
            id="cantidad"
            name="cantidad"
            type="number"
            min="1"
            value={form.cantidad}
            onChange={handleChange}
            placeholder="Cantidad a producir"
          />
        </div>

        <div className="form-group">
          <label htmlFor="fecha_vencimiento">Fecha de vencimiento</label>
          <input
            id="fecha_vencimiento"
            name="fecha_vencimiento"
            type="date"
            min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}
            value={form.fecha_vencimiento}
            onChange={handleChange}
          />
        </div>

        <div className="form-actions">
          <Button type="submit" disabled={loading}>
            {loading ? 'Creando...' : 'Crear orden'}
          </Button>
          <Button variant="secondary" onClick={() => navigate('/planificacion')}>
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  );
}
