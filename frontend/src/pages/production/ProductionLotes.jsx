import { useCallback, useEffect, useState } from 'react';
import { productionApi } from '../../api/production';
import { useAuth } from '../../context/useAuth';
import { ROLE_NAME } from '../../constants/roles';
import DataTable from '../../components/ui/DataTable';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import '../../styles/pages.css';

const INITIAL_FORM = {
  nombreProducto: '',
  fechaCaducidad: '',
  noOrden: '',
  cantidad: '',
  tipo: '',
  formulaId: '',
};

export default function ProductionLotes() {
  const { user } = useAuth();
  const isSupervisor = user?.rol === ROLE_NAME.SUPERVISOR_PRODUCTION || user?.rol === ROLE_NAME.ADMIN;
  const [lotes, setLotes] = useState([]);
  const [formulas, setFormulas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [form, setForm] = useState(INITIAL_FORM);
  const [editId, setEditId] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [mostrarTodos, setMostrarTodos] = useState(false);

  const [modalEliminar, setModalEliminar] = useState(null);
  const [modalFinalizar, setModalFinalizar] = useState(null);
  const [comentarioFinalizar, setComentarioFinalizar] = useState('');

  const cargarFormulas = useCallback(async () => {
    try {
      const { data } = await productionApi.obtenerFormulasActivas();
      setFormulas(Array.isArray(data) ? data : data?.data || []);
    } catch {
      setFormulas([]);
    }
  }, []);

  const cargarLotes = useCallback(async (todos = false) => {
    try {
      setLoading(true);
      setError(null);
      const { data } = todos
        ? await productionApi.obtenerTodosLotes()
        : await productionApi.obtenerLotesVisibles();
      setLotes(Array.isArray(data) ? data : data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'No se pudieron cargar los lotes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarFormulas();
    cargarLotes(mostrarTodos);
  }, [cargarFormulas, cargarLotes, mostrarTodos]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!form.nombreProducto || !form.fechaCaducidad || !form.noOrden || !form.cantidad || !form.tipo) {
      setError('Nombre, fecha, no. orden, cantidad y tipo son obligatorios');
      return;
    }

    const payload = {
      nombreProducto: form.nombreProducto,
      fechaCaducidad: form.fechaCaducidad,
      noOrden: form.noOrden,
      cantidad: Number(form.cantidad),
      tipo: form.tipo,
      ...(form.formulaId ? { formulaId: Number(form.formulaId) } : {}),
    };

    try {
      setGuardando(true);
      if (editId) {
        await productionApi.actualizarLote(editId, payload);
        setSuccess('Lote actualizado correctamente');
      } else {
        if (!payload.formulaId) {
          setError('Para crear lote debes seleccionar formula');
          return;
        }
        await productionApi.crearLote(payload);
        setSuccess('Lote creado correctamente');
      }
      resetForm();
      cargarLotes(mostrarTodos);
    } catch (err) {
      setError(err.response?.data?.message || 'Error al guardar lote');
    } finally {
      setGuardando(false);
    }
  };

  const handleEditar = (lote) => {
    setEditId(lote.id);
    setForm({
      nombreProducto: lote.nombreProducto || '',
      fechaCaducidad: lote.fechaCaducidad
        ? new Date(lote.fechaCaducidad).toISOString().split('T')[0]
        : '',
      noOrden: lote.noOrden || '',
      cantidad: lote.cantidad || '',
      tipo: lote.tipo || '',
      formulaId: lote.formulaId || '',
    });
    setError(null);
    setSuccess(null);
  };

  const handleEliminar = async (id) => {
    try {
      await productionApi.eliminarLote(id);
      setModalEliminar(null);
      setSuccess('Lote eliminado correctamente');
      if (editId === id) resetForm();
      cargarLotes(mostrarTodos);
    } catch (err) {
      setModalEliminar(null);
      setError(err.response?.data?.message || 'Error al eliminar lote');
    }
  };

  const handleFinalizar = async (id) => {
    if (!comentarioFinalizar.trim()) {
      setError('Debes ingresar comentario para finalizar');
      return;
    }

    try {
      await productionApi.finalizarLote(id, { comentario: comentarioFinalizar });
      setModalFinalizar(null);
      setComentarioFinalizar('');
      setSuccess('Lote finalizado correctamente');
      cargarLotes(mostrarTodos);
    } catch (err) {
      setModalFinalizar(null);
      setComentarioFinalizar('');
      setError(err.response?.data?.message || 'Error al finalizar lote');
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '--';
    return new Date(dateStr).toLocaleDateString('es-GT', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const isRejectedStatus = (value) => {
    if (!value) return false;
    const normalized = String(value).trim().toLowerCase();
    return normalized === 'rechazado' || normalized === 'rejected';
  };

  const columns = [
    { key: 'id', label: 'ID' },
    { key: 'correlativo', label: 'Correlativo' },
    { key: 'nombreProducto', label: 'Producto' },
    { key: 'noOrden', label: 'No. Orden' },
    { key: 'cantidad', label: 'Cantidad' },
    { key: 'tipo', label: 'Tipo' },
    { key: 'estado', label: 'Estado' },
    {
      key: 'fechaCaducidad',
      label: 'Caducidad',
      render: (row) => formatDate(row.fechaCaducidad),
    },
    {
      key: 'acciones',
      label: 'Acciones',
      width: '260px',
      render: (row) => {
        if (isRejectedStatus(row.estado)) {
          return '--';
        }

        return (
          <div className="table-actions">
            <Button size="sm" variant="secondary" onClick={() => handleEditar(row)}>
              Editar
            </Button>
            {isSupervisor && (
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  setModalFinalizar({ id: row.id, nombre: row.correlativo || row.nombreProducto });
                  setComentarioFinalizar('');
                }}
              >
                Finalizar
              </Button>
            )}
            <Button
              size="sm"
              variant="danger"
              onClick={() => setModalEliminar({ id: row.id, nombre: row.correlativo || row.nombreProducto })}
            >
              Eliminar
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Lotes de produccion</h1>
          <p>Crear, modificar, finalizar y eliminar lotes</p>
        </div>
        {isSupervisor && (
          <Button
            variant="secondary"
            onClick={() => setMostrarTodos((prev) => !prev)}
          >
            {mostrarTodos ? 'Ver solo visibles' : 'Ver todos'}
          </Button>
        )}
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      <form className="page-form" onSubmit={handleSubmit} style={{ marginBottom: '20px', maxWidth: '980px' }}>
        <div className="form-row">
          <div className="form-group">
            <label htmlFor="nombreProducto">Nombre producto</label>
            <input id="nombreProducto" name="nombreProducto" value={form.nombreProducto} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label htmlFor="fechaCaducidad">Fecha caducidad</label>
            <input id="fechaCaducidad" name="fechaCaducidad" type="date" value={form.fechaCaducidad} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label htmlFor="noOrden">No. orden</label>
            <input id="noOrden" name="noOrden" value={form.noOrden} onChange={handleChange} />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="cantidad">Cantidad</label>
            <input id="cantidad" name="cantidad" type="number" min="1" value={form.cantidad} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label htmlFor="tipo">Tipo</label>
            <input id="tipo" name="tipo" value={form.tipo} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label htmlFor="formulaId">Formula activa</label>
            <select id="formulaId" name="formulaId" value={form.formulaId} onChange={handleChange}>
              <option value="">Seleccionar formula</option>
              {formulas.map((formula) => (
                <option key={formula.id} value={formula.id}>
                  {formula.sigla} - {formula.nombre}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-actions">
          <Button type="submit" disabled={guardando}>
            {guardando ? 'Guardando...' : editId ? 'Guardar cambios' : 'Crear lote'}
          </Button>
          {editId && (
            <Button variant="secondary" onClick={resetForm}>
              Cancelar edicion
            </Button>
          )}
        </div>
      </form>

      {loading ? (
        <Loading message="Cargando lotes..." />
      ) : (
        <DataTable columns={columns} data={lotes} emptyMessage="No hay lotes registrados" />
      )}

      {modalEliminar && (
        <Modal
          title="Eliminar lote"
          onConfirm={() => handleEliminar(modalEliminar.id)}
          onCancel={() => setModalEliminar(null)}
          confirmText="Confirmar"
          confirmVariant="danger"
        >
          Se eliminara el lote <strong>{modalEliminar.nombre}</strong>.
        </Modal>
      )}

      {modalFinalizar && (
        <Modal
          title="Finalizar lote"
          onConfirm={() => handleFinalizar(modalFinalizar.id)}
          onCancel={() => {
            setModalFinalizar(null);
            setComentarioFinalizar('');
          }}
          confirmText="Finalizar"
          confirmVariant="primary"
        >
          <p style={{ marginBottom: '10px' }}>
            Finalizar lote <strong>{modalFinalizar.nombre}</strong>.
          </p>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="comentarioFinalizar">Comentario</label>
            <textarea
              id="comentarioFinalizar"
              value={comentarioFinalizar}
              onChange={(e) => setComentarioFinalizar(e.target.value)}
              placeholder="Comentario de finalizacion"
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
