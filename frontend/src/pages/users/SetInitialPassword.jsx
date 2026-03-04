import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../../api/auth';
import './AuthFlow.css';

function isTokenProblemMessage(message) {
  if (!message) {
    return false;
  }

  const normalized = String(message).toLowerCase();

  return normalized.includes('token') && (
    normalized.includes('expir')
    || normalized.includes('inválid')
    || normalized.includes('invalid')
    || normalized.includes('no contiene token')
  );
}

function getErrorMessage(error) {
  const responseMessage = error?.response?.data?.message;

  if (Array.isArray(responseMessage)) {
    return responseMessage.join(', ');
  }

  return responseMessage || error?.message || 'No fue posible establecer la contraseña.';
}

export default function SetInitialPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = useMemo(() => searchParams.get('token') || '', [searchParams]);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showResendPasswordSetup, setShowResendPasswordSetup] = useState(false);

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
    ? 'El enlace no contiene token. Solicita nuevamente el correo para definir tu contraseña.'
    : '';

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (tokenError) {
      setError(tokenError);
      setShowResendPasswordSetup(true);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');
    setShowResendPasswordSetup(false);

    try {
      const response = await authApi.setInitialPassword({
        token,
        newPassword,
      });

      const backendMessage = response?.data?.message;
      setSuccess(backendMessage || 'Contraseña inicial configurada. Ya puedes iniciar sesión.');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      setShowResendPasswordSetup(isTokenProblemMessage(message));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-flow-page">
      <form className="auth-flow-card" onSubmit={handleSubmit}>
        <h1>Configurar contraseña inicial</h1>
        <p>Ingresa tu nueva contraseña para activar tu acceso.</p>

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
          {submitting ? 'Guardando...' : 'Guardar contraseña'}
        </button>

        <div className="auth-flow-actions">
          <Link to="/login" className="auth-flow-link">Ir a iniciar sesión</Link>
          {showResendPasswordSetup ? (
            <Link to="/auth/resend-password-setup" className="auth-flow-link auth-flow-link-secondary">
              Reenviar correo de contraseña
            </Link>
          ) : null}
          <Link to="/registro" className="auth-flow-link auth-flow-link-secondary">Volver al registro</Link>
        </div>
      </form>
    </div>
  );
}
