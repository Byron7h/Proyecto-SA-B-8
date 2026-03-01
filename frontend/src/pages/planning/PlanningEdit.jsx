import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { planningApi } from '../../api/planning';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import Loading from '../../components/ui/Loading';
import '../../styles/pages.css';

export default function PlanningEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const { data: orden } = await planningApi.obtenerPorId(id);
        setForm({
          descripcion: orden.descripcion || '',
          producto: orden.producto || '',
          cantidad: orden.cantidad || '',
          fecha_vencimiento: orden.fecha_vencimiento
            ? orden.fecha_vencimiento.split('T')[0]
            : '',
        });
      } catch {
        setError('Error al cargar los datos de la orden');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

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
      setSaving(true);
      await planningApi.guardarModificacion(id, {
        ...form,
        cantidad: Number(form.cantidad),
      });
      navigate('/planificacion');
    } catch (err) {
      setError(err.response?.data?.message || 'Error al guardar los cambios');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading message="Cargando orden..." />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Editar orden #{id}</h1>
          <p>Modifique los campos y guarde los cambios</p>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      {form && (
        <form className="page-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="producto">Producto</label>
            <input
              id="producto"
              name="producto"
              type="text"
              value={form.producto}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="descripcion">Descripcion</label>
            <textarea
              id="descripcion"
              name="descripcion"
              value={form.descripcion}
              onChange={handleChange}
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
            <Button type="submit" disabled={saving}>
              {saving ? 'Guardando...' : 'Guardar cambios'}
            </Button>
            <Button variant="secondary" onClick={() => navigate('/planificacion')}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
