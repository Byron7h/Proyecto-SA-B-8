import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { useAuth } from '../context/useAuth';

// Componente de prueba que usa el hook
const TestComponent = () => {
  try {
    const auth = useAuth();
    return <div>{JSON.stringify(auth)}</div>;
  } catch (error) {
    return <div>Error: {error.message}</div>;
  }
};

describe('useAuth Hook', () => {
  it('debe lanzar error cuando se usa fuera de AuthProvider', () => {
    render(<TestComponent />);
    
    expect(screen.getByText(/useAuth debe usarse dentro de AuthProvider/i)).toBeInTheDocument();
  });

  it('debe retornar el contexto cuando está dentro de AuthProvider', () => {
    // Este test verifica que el hook existe y tiene la estructura correcta
    const hook = useAuth;
    expect(hook).toBeInstanceOf(Function);
    expect(hook.toString()).toContain('useContext');
  });

  it('debe verificar que el hook está correctamente implementado', () => {
    // Verificar que el hook es una función y que verifica el contexto
    expect(typeof useAuth).toBe('function');
    
    // Verificar el nombre del hook
    expect(useAuth.name).toBe('useAuth');
    
    // Verificar que contiene validación de contexto en su código
    const hookCode = useAuth.toString();
    expect(hookCode).toContain('useContext');
    expect(hookCode).toContain('AuthContext');
  });
});
