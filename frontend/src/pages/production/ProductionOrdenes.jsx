import { useCallback, useEffect, useState } from 'react';
import { productionApi } from '../../api/production';
import DataTable from '../../components/ui/DataTable';
import Button from '../../components/ui/Button';
import Loading from '../../components/ui/Loading';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import '../../styles/pages.css';

export default function ProductionOrdenes() {
  
  
  const [ordenes, setOrdenes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [modalIniciar, setModalIniciar] = useState(null);
  const [modalFinalizar, setModalFinalizar] = useState(null);
  const [noLote, setNoLote] = useState('');
  const [comentario, setComentario] = useState('');

  useEffect(() => {
    
  }, []);

  const cargar = useCallback(async () => {
    try {
      
      const token = localStorage.getItem('accessToken') ||
        localStorage.getItem('token') ||
        sessionStorage.getItem('accessToken');
      
      
      setLoading(true);
      setError(null);
      const response = await productionApi.obtenerOrdenes();
     
    
      
      const ordenesArray = Array.isArray(response.data) ? response.data : response.data?.data || [];
      
      
      setOrdenes(ordenesArray);
    } catch (err) {
      
      setError(err.response?.data?.message || 'No se pudieron cargar las ordenes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {

    cargar();
  }, [cargar]);

  const handleIniciar = async (id) => {
    try {
      await productionApi.iniciarOrden(id);
      setModalIniciar(null);
      setSuccess('Orden iniciada correctamente');
      cargar();
    } catch (err) {
      setModalIniciar(null);
      setError(err.response?.data?.message || 'Error al iniciar orden');
    }
  };

  const handleFinalizar = async (id) => {
    if (!noLote.trim() || !comentario.trim()) {
      setError('No. de lote y comentario son obligatorios');
      return;
    }

    try {
      await productionApi.finalizarOrden({
        id,
        noLote: noLote.trim(),
        comentario: comentario.trim(),
      });
      setModalFinalizar(null);
      setNoLote('');
      setComentario('');
      setSuccess('Orden finalizada correctamente');
      cargar();
    } catch (err) {
      setModalFinalizar(null);
      setNoLote('');
      setComentario('');
      setError(err.response?.data?.message || 'Error al finalizar orden');
    }
  };

  const getEstado = (row) => row.estado || row.status || '--';

  const formatDate = (dateStr) => {
    if (!dateStr) return '--';
    return new Date(dateStr).toLocaleDateString('es-GT', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const columns = [
    { key: 'id', label: 'ID' },
    {
      key: 'noOrden',
      label: 'No. Orden',
      render: (row) => row.noOrden || row.numeroOrden || '--',
    },
    {
      key: 'productoAProducir',
      label: 'Producto',
      render: (row) => row.productoAProducir || row.producto || '--',
    },
    {
      key: 'descripcion',
      label: 'Descripcion',
      render: (row) => row.descripcion || '--',
    },
    {
      key: 'estado',
      label: 'Estado',
      render: (row) => getEstado(row),
    },
    {
      key: 'fechaLimite',
      label: 'Fecha limite',
      render: (row) => formatDate(row.fechaLimite || row.fecha_vencimiento),
    },
    {
      key: 'acciones',
      label: 'Acciones',
      width: '220px',
      render: (row) => (
        <div className="table-actions">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setModalIniciar({ id: row.id, orden: row.noOrden || row.numeroOrden })}
          >
            Iniciar
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              setModalFinalizar({ id: row.id, orden: row.noOrden || row.numeroOrden });
              setNoLote('');
              setComentario('');
            }}
          >
            Finalizar
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Ordenes para produccion</h1>
          <p>Gestion de ordenes con estado para producir</p>
        </div>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {success && <Alert type="success">{success}</Alert>}

      {loading ? (
        <Loading message="Cargando ordenes..." />
      ) : (
        <DataTable columns={columns} data={ordenes} emptyMessage="No hay ordenes para produccion" />
      )}

      {modalIniciar && (
        <Modal
          title="Iniciar orden"
          onConfirm={() => handleIniciar(modalIniciar.id)}
          onCancel={() => setModalIniciar(null)}
          confirmText="Iniciar"
          confirmVariant="success"
        >
          Se iniciara la orden <strong>{modalIniciar.orden || `#${modalIniciar.id}`}</strong>.
        </Modal>
      )}

      {modalFinalizar && (
        <Modal
          title="Finalizar orden"
          onConfirm={() => handleFinalizar(modalFinalizar.id)}
          onCancel={() => {
            setModalFinalizar(null);
            setNoLote('');
            setComentario('');
          }}
          confirmText="Finalizar"
          confirmVariant="primary"
        >
          <p style={{ marginBottom: '10px' }}>
            Finalizar orden <strong>{modalFinalizar.orden || `#${modalFinalizar.id}`}</strong>.
          </p>
          <div className="form-group">
            <label htmlFor="noLote">No. lote</label>
            <input
              id="noLote"
              value={noLote}
              onChange={(e) => setNoLote(e.target.value)}
              placeholder="Ej: AFC-01-2026"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="comentarioOrden">Comentario</label>
            <textarea
              id="comentarioOrden"
              value={comentario}
              onChange={(e) => setComentario(e.target.value)}
              placeholder="Comentario de finalizacion"
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
