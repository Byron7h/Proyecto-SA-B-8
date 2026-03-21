import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Button from '../components/ui/Button';

describe('Button Component', () => {
  it('debe renderizar el botón con el texto correcto', () => {
    render(<Button>Haz clic</Button>);
    const button = screen.getByRole('button', { name: /haz clic/i });
    expect(button).toBeInTheDocument();
  });

  it('debe llamar a onClick cuando se hace clic', async () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Enviar</Button>);
    
    const button = screen.getByRole('button', { name: /enviar/i });
    await userEvent.click(button);
    
    expect(handleClick).toHaveBeenCalledOnce();
  });

  it('debe estar deshabilitado cuando disabled=true', () => {
    const handleClick = vi.fn();
    render(
      <Button disabled onClick={handleClick}>
        Botón deshabilitado
      </Button>
    );
    
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('disabled');
  });
});
