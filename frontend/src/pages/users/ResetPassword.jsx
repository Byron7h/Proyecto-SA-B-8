import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../../api/auth';
import './AuthFlow.css';

function getErrorMessage(error) {
  const responseMessage = error?.response?.data?.message;

  if (Array.isArray(responseMessage)) {
    return responseMessage.join(', ');
  }

  return responseMessage || error?.message || 'No fue posible restablecer la contraseña.';
}

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = useMemo(() => searchParams.get('token') || '', [searchParams]);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!success) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      navigate('/login');
    }, 3000);

    return () => window.clearTimeout(timeoutId);
  }, [success, navigate]);

  const tokenError = !token
    ? 'El enlace no contiene token. Solicita nuevamente la recuperación de contraseña.'
    : '';

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (tokenError) {
      setError(tokenError);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const response = await authApi.resetPassword({
        token,
        newPassword,
        confirmPassword,
      });

      const backendMessage = response?.data?.message;
      setSuccess(backendMessage || 'Contraseña restablecida correctamente.');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-flow-page">
      <form className="auth-flow-card" onSubmit={handleSubmit}>
        <h1>Restablecer contraseña</h1>
        <p>Define una nueva contraseña para tu cuenta.</p>

        {tokenError ? <p className="auth-flow-error">{tokenError}</p> : null}

        <label htmlFor="newPassword">Nueva contraseña</label>
        <input
          id="newPassword"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          minLength={8}
          required
          disabled={Boolean(tokenError)}
        />

        <label htmlFor="confirmPassword">Confirmar contraseña</label>
        <input
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          minLength={8}
          required
          disabled={Boolean(tokenError)}
        />

        <p className="auth-flow-note">
          Debe incluir al menos: una mayúscula, una minúscula, un número y un carácter especial.
        </p>

        {error ? <p className="auth-flow-error">{error}</p> : null}
        {success ? <p className="auth-flow-success">{success}</p> : null}
        {success ? <p className="auth-flow-note">Serás redirigido a iniciar sesión en 3 segundos.</p> : null}

        <button type="submit" disabled={submitting || Boolean(tokenError)}>
          {submitting ? 'Guardando...' : 'Restablecer contraseña'}
        </button>

        <div className="auth-flow-actions">
          <Link to="/login" className="auth-flow-link">Ir a iniciar sesión</Link>
          <Link to="/registro" className="auth-flow-link auth-flow-link-secondary">Volver al registro</Link>
        </div>
      </form>
    </div>
  );
}
