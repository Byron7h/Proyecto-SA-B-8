import { createContext, useState, useEffect } from 'react';
import { inventarioApi } from '../api/inventario';
import { useAuth } from './useAuth';

export const CartContext = createContext();

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cartCount, setCartCount] = useState(0);
  const [cartTotal, setCartTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadCartInfo = async () => {
    try {
      const { data } = await inventarioApi.obtenerCarrito();
      const items = data?.items ?? [];
      const total = data?.resumen?.total ?? 0;
      const unidades = items.reduce((acc, item) => acc + Number(item?.cantidad ?? 0), 0);
      setCartCount(unidades);
      setCartTotal(total);
    } catch {
      setCartCount(0);
      setCartTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setCartCount(0);
      setCartTotal(0);
      setLoading(false);
      return;
    }

    loadCartInfo();
  }, [isAuthenticated]);

  return (
    <CartContext.Provider value={{ cartCount, cartTotal, loading, refreshCart: loadCartInfo }}>
      {children}
    </CartContext.Provider>
  );
}
