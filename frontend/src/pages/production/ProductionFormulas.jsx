import { useCallback, useEffect, useMemo, useState } from 'react';
import { productionApi } from '../../api/production';
import DataTable from '../../components/ui/DataTable';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import '../../styles/pages.css';

const INITIAL_FORM = {
  nombre: '',
  sigla: '',
  compuestos: '',
  estado: 'Activa',
};

export default function ProductionFormulas() {
  const [formulas, setFormulas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [form, setForm] = useState(INITIAL_FORM);
  const [guardando, setGuardando] = useState(false);
  const [editId, setEditId] = useState(null);
  const [deleteModal, setDeleteModal] = useState(null);
  const [mostrarCrear, setMostrarCrear] = useState(true);
  const [filtros, setFiltros] = useState({ q: '', estado: 'TODOS' });
  const [filtrosAplicados, setFiltrosAplicados] = useState({ q: '', estado: 'TODOS' });

  const cargar = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await productionApi.obtenerFormulas();
      setFormulas(Array.isArray(data) ? data : data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudieron cargar las formulas');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFiltrosAplicados(filtros);
    }, 250);

    return () => clearTimeout(timer);
  }, [filtros]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditId(null);
  };

  const parseCompuestos = (value) =>
    value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.nombre || !form.sigla || !form.compuestos) {
      setError('Nombre, sigla y compuestos son obligatorios');
      return;
    }

    const payload = {
      nombre: form.nombre,
      sigla: form.sigla,
      compuestos: parseCompuestos(form.compuestos),
      estado: form.estado,
    };

    try {
      setGuardando(true);
      if (editId) {
        await productionApi.actualizarFormula(editId, payload);
        setSuccess('Formula actualizada correctamente');
      } else {
        await productionApi.crearFormula(payload);
        setSuccess('Formula creada correctamente');
      }
      resetForm();
      cargar();
    } catch (err) {
      setError(err.response?.data?.message || 'Error al guardar la formula');
    } finally {
      setGuardando(false);
    }
  };

  const handleEditar = (formula) => {
    setMostrarCrear(true);
    setEditId(formula.id);
    setForm({
      nombre: formula.nombre || '',
      sigla: formula.sigla || '',
      compuestos: Array.isArray(formula.compuestos)
        ? formula.compuestos.join(', ')
        : '',
      estado: formula.estado || 'Activa',
    });
    setSuccess(null);
    setError(null);
  };

  const handleEliminar = async (id) => {
    try {
      await productionApi.eliminarFormula(id);
      setDeleteModal(null);
      setSuccess('Formula inactivada correctamente');
      if (editId === id) resetForm();
      cargar();
    } catch (err) {
      setDeleteModal(null);
      setError(err.response?.data?.message || 'Error al eliminar formula');
    }
  };

  const columns = [
    { key: 'id', label: 'ID' },
    { key: 'nombre', label: 'Nombre' },
    { key: 'sigla', label: 'Sigla' },
    {
      key: 'compuestos',
      label: 'Compuestos',
      render: (row) =>
        Array.isArray(row.compuestos)
          ? row.compuestos.join(', ')
          : row.compuestos || '--',
    },
    { key: 'estado', label: 'Estado' },
    {
      key: 'acciones',
      label: 'Acciones',
      width: '210px',
      render: (row) => (
        <div className="table-actions">
          <Button size="sm" variant="secondary" onClick={() => handleEditar(row)}>
            Editar
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() =>
              setDeleteModal({
                id: row.id,
                nombre: row.nombre,
              })
            }
          >
            Eliminar
          </Button>
        </div>
      ),
    },
  ];

  const formulasFiltradas = useMemo(() => {
    const q = filtrosAplicados.q.trim().toLowerCase();
    return [...formulas]
      .filter((formula) => {
        const coincideEstado =
          filtrosAplicados.estado === 'TODOS' ||
          (formula.estado || '').toLowerCase() === filtrosAplicados.estado.toLowerCase();

        if (!coincideEstado) return false;
        if (!q) return true;

        const compuestosTexto = Array.isArray(formula.compuestos)
          ? formula.compuestos.join(' ')
          : String(formula.compuestos || '');

        return [formula.nombre, formula.sigla, compuestosTexto, formula.estado]
          .map((value) => String(value || '').toLowerCase())
          .some((value) => value.includes(q));
      })
      .sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
  }, [formulas, filtrosAplicados]);

  const handleFiltroChange = (e) => {
    const { name, value } = e.target;
    setFiltros((prev) => ({ ...prev, [name]: value }));
  };

  const handleBuscar = (e) => {
    e.preventDefault();
    setFiltrosAplicados(filtros);
  };

  const handleLimpiar = () => {
    const reset = { q: '', estado: 'TODOS' };
    setFiltros(reset);
    setFiltrosAplicados(reset);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Formulas de produccion</h1>
          <p>Crear, modificar o inactivar formulas</p>
        </div>
        <Button
          variant="primary"
          onClick={() => setMostrarCrear((prev) => !prev)}
        >
          {mostrarCrear ? 'Ocultar creacion de formula' : 'Crear nueva formula'}
        </Button>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      {mostrarCrear && (
        <section style={{ marginBottom: '18px' }}>
          <h2 className="section-title">Crear formula</h2>
          <form className="page-form" onSubmit={handleSubmit} style={{ marginBottom: 0, maxWidth: '100%' }}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="nombre">Nombre</label>
                <input id="nombre" name="nombre" value={form.nombre} onChange={handleChange} />
              </div>
              <div className="form-group">
                <label htmlFor="sigla">Sigla</label>
                <input id="sigla" name="sigla" value={form.sigla} onChange={handleChange} maxLength={10} />
              </div>
              <div className="form-group">
                <label htmlFor="estado">Estado</label>
                <select id="estado" name="estado" value={form.estado} onChange={handleChange}>
                  <option value="Activa">Activa</option>
                  <option value="Inactiva">Inactiva</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="compuestos">Compuestos (separados por coma)</label>
              <textarea
                id="compuestos"
                name="compuestos"
                value={form.compuestos}
                onChange={handleChange}
                placeholder="Ej: Acetaminofen, Excipiente A"
              />
            </div>

            <div className="form-actions">
              <Button type="submit" disabled={guardando}>
                {guardando ? 'Guardando...' : editId ? 'Guardar cambios' : 'Crear formula'}
              </Button>
              {editId && (
                <Button variant="secondary" onClick={resetForm}>
                  Cancelar edicion
                </Button>
              )}
            </div>
          </form>
        </section>
      )}

      <h2 className="section-title">Formulas creadas</h2>
      <form className="logs-filters" onSubmit={handleBuscar}>
        <div className="logs-filters-row">
          <div className="filter-group">
            <label htmlFor="formula-estado">Estado</label>
            <select
              id="formula-estado"
              name="estado"
              className="filter-input"
              value={filtros.estado}
              onChange={handleFiltroChange}
            >
              <option value="TODOS">Todos</option>
              <option value="Activa">Activa</option>
              <option value="Inactiva">Inactiva</option>
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="formula-busqueda">Buscar</label>
            <input
              id="formula-busqueda"
              name="q"
              className="filter-input"
              value={filtros.q}
              onChange={handleFiltroChange}
              placeholder="Nombre, sigla o compuesto"
            />
          </div>
        </div>

        <div className="logs-filters-actions">
          <Button type="submit">Buscar</Button>
          <Button type="button" variant="secondary" onClick={handleLimpiar}>
            Limpiar
          </Button>
        </div>
      </form>

      {loading ? (
        <Loading message="Cargando formulas..." />
      ) : (
        <DataTable columns={columns} data={formulasFiltradas} emptyMessage="No hay formulas para los filtros seleccionados" />
      )}

      {deleteModal && (
        <Modal
          title="Eliminar formula"
          onConfirm={() => handleEliminar(deleteModal.id)}
          onCancel={() => setDeleteModal(null)}
          confirmText="Confirmar"
          confirmVariant="danger"
        >
          Se inactivara la formula <strong>{deleteModal.nombre}</strong>.
        </Modal>
      )}
    </div>
  );
}
