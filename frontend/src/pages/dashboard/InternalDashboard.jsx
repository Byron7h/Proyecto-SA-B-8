import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { planningApi } from '../../api/planning';
import { inventarioApi } from '../../api/inventario';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/useAuth';
import { ROLE_NAME } from '../../constants/roles';
import '../../styles/pages.css';

export default function InternalDashboard() {
  const { user } = useAuth();
  const rol = user?.rol;
  const isChiefPlanning = rol === ROLE_NAME.CHIEF_PLANNING;
  const isAssistantPlanning = rol === ROLE_NAME.ASSISTANT_PLANNING;
  const isSupervisorInventory = rol === ROLE_NAME.SUPERVISOR_INVENTORY;
  const isOperatorInventory = rol === ROLE_NAME.OPERATOR_INVENTORY;
  const isInventoryRole = isSupervisorInventory || isOperatorInventory;

  const [stats, setStats] = useState({
    creadas: 0,
    caducadas: 0,
    enProduccion: 0,
  });

  const [inventoryStats, setInventoryStats] = useState({
    totalStock: 0,
    bajoStock: 0,
    lotes: 0,
    pedidos: 0,
  });

  useEffect(() => {
    async function load() {
      try {
        if (isChiefPlanning) {
          // CHIEF_PLANNING: acceso a /creadas y /en-produccion (NO a /caducadas)
          const [creadas, produccion] = await Promise.all([
            planningApi.obtenerCreadas(),
            planningApi.obtenerEnProduccion(),
          ]);
          setStats((prev) => ({
            ...prev,
            creadas: Array.isArray(creadas.data) ? creadas.data.length : 0,
            enProduccion: Array.isArray(produccion.data) ? produccion.data.length : 0,
          }));
        } else if (isAssistantPlanning) {
          // ASSISTANT_PLANNING: acceso a /caducadas y /en-produccion (NO a /creadas)
          const [caducadas, produccion] = await Promise.all([
            planningApi.obtenerCaducadas(),
            planningApi.obtenerEnProduccion(),
          ]);
          setStats((prev) => ({
            ...prev,
            caducadas: Array.isArray(caducadas.data) ? caducadas.data.length : 0,
            enProduccion: Array.isArray(produccion.data) ? produccion.data.length : 0,
          }));
        }
        // Otros roles no tienen acceso a endpoints de planning, se quedan en 0
      } catch {
        // Si el backend no responde se mantienen los valores por defecto
      }
    }

    async function loadInventory() {
      try {
        if (isSupervisorInventory) {
          const [stock, bajoStock, lotes] = await Promise.all([
            inventarioApi.obtenerStock(),
            inventarioApi.obtenerBajoStock(),
            inventarioApi.obtenerLotes(),
          ]);
          setInventoryStats({
            totalStock: Array.isArray(stock.data) ? stock.data.length : 0,
            bajoStock: Array.isArray(bajoStock.data) ? bajoStock.data.length : 0,
            lotes: Array.isArray(lotes.data) ? lotes.data.length : 0,
            pedidos: 0,
          });
        } else if (isOperatorInventory) {
          const [stock, bajoStock, pedidos] = await Promise.all([
            inventarioApi.obtenerStock(),
            inventarioApi.obtenerBajoStock(),
            inventarioApi.obtenerPedidos(),
          ]);
          setInventoryStats({
            totalStock: Array.isArray(stock.data) ? stock.data.length : 0,
            bajoStock: Array.isArray(bajoStock.data) ? bajoStock.data.length : 0,
            lotes: 0,
            pedidos: Array.isArray(pedidos.data) ? pedidos.data.length : 0,
          });
        }
      } catch {
        // Si el backend no responde se mantienen los valores por defecto
      }
    }

    load();
    loadInventory();
  }, [isChiefPlanning, isAssistantPlanning, isSupervisorInventory, isOperatorInventory]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Panel de control</h1>
          <p>Resumen del estado actual del sistema</p>
        </div>
      </div>

      <div className="stats-grid">
        {isChiefPlanning && (
          <div className="stat-card stat-card-accent">
            <div className="stat-card-label">Ordenes creadas</div>
            <div className="stat-card-value">{stats.creadas}</div>
          </div>
        )}
        {(isChiefPlanning || isAssistantPlanning) && (
          <div className="stat-card">
            <div className="stat-card-label">En produccion</div>
            <div className="stat-card-value">{stats.enProduccion}</div>
          </div>
        )}
        {isAssistantPlanning && (
          <div className="stat-card">
            <div className="stat-card-label">Ordenes caducadas</div>
            <div className="stat-card-value">{stats.caducadas}</div>
          </div>
        )}
        {isInventoryRole ? (
          <>
            <div className="stat-card stat-card-accent">
              <div className="stat-card-label">Stock en inventario</div>
              <div className="stat-card-value">{inventoryStats.totalStock}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-label">Bajo stock</div>
              <div className="stat-card-value">{inventoryStats.bajoStock}</div>
            </div>
            {isSupervisorInventory && (
              <div className="stat-card">
                <div className="stat-card-label">Lotes disponibles</div>
                <div className="stat-card-value">{inventoryStats.lotes}</div>
              </div>
            )}
            {isOperatorInventory && (
              <div className="stat-card">
                <div className="stat-card-label">Pedidos registrados</div>
                <div className="stat-card-value">{inventoryStats.pedidos}</div>
              </div>
            )}
          </>
        ) : (
          <div className="stat-card">
            <div className="stat-card-label">Calidad</div>
            <div className="stat-card-value" style={{ color: 'var(--color-text-muted)' }}>--</div>
          </div>
        )}
      </div>

      <div className="stats-grid">
        {isChiefPlanning && (
          <Link to="/planificacion">
            <Button variant="primary">Ver ordenes de planificacion</Button>
          </Link>
        )}
        {isChiefPlanning && (
          <Link to="/planificacion/nueva">
            <Button variant="secondary">Crear nueva orden</Button>
          </Link>
        )}
        {isSupervisorInventory && (
          <Link to="/inventario/lotes">
            <Button variant="primary">Ver stock por lote</Button>
          </Link>
        )}
        {isSupervisorInventory && (
          <Link to="/inventario/stock">
            <Button variant="secondary">Ver inventario general</Button>
          </Link>
        )}
        {isOperatorInventory && (
          <Link to="/inventario/stock">
            <Button variant="primary">Ver inventario</Button>
          </Link>
        )}
        {isOperatorInventory && (
          <Link to="/inventario/pedidos">
            <Button variant="secondary">Ver pedidos</Button>
          </Link>
        )}
      </div>
    </div>
  );
}
