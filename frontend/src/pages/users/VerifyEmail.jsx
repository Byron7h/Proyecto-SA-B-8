import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../../api/auth';
import './AuthFlow.css';

function getErrorMessage(error) {
  const responseMessage = error?.response?.data?.message;

  if (Array.isArray(responseMessage)) {
    return responseMessage.join(', ');
  }

  return responseMessage || error?.message || 'No fue posible confirmar el correo.';
}

export default function VerifyEmail() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = useMemo(() => searchParams.get('token') || '', [searchParams]);

  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('Validando token de confirmación...');

  useEffect(() => {
    const executeVerification = async () => {
      if (!token) {
        setStatus('error');
        setMessage('El enlace no contiene token. Solicita nuevamente el correo de verificación.');
        return;
      }

      try {
        const response = await authApi.verifyEmail({ token });
        const backendMessage = response?.data?.message;
        const setupToken = response?.data?.data?.passwordSetupToken;

        setStatus('success');
        setMessage(backendMessage || 'Correo verificado correctamente. Ya puedes iniciar sesión.');

        if (!setupToken) {
          setStatus('error');
          setMessage('Se verificó el correo, pero no se recibió token para definir contraseña. Solicita reenviar el correo.');
          return;
        }

        navigate(`/auth/set-initial-password?token=${encodeURIComponent(setupToken)}`, {
          replace: true,
        });
      } catch (error) {
        setStatus('error');
        setMessage(getErrorMessage(error));
      }
    };

    executeVerification();
  }, [navigate, token]);

  return (
    <div className="auth-flow-page">
      <section className="auth-flow-card">
        <h1>Confirmación de correo</h1>

        {status === 'loading' ? <p>{message}</p> : null}
        {status === 'success' ? <p className="auth-flow-success">{message}</p> : null}
        {status === 'error' ? <p className="auth-flow-error">{message}</p> : null}

        <div className="auth-flow-actions">
          <Link to="/login" className="auth-flow-link">Ir a iniciar sesión</Link>
          <Link to="/auth/resend-verification" className="auth-flow-link auth-flow-link-secondary">Reenviar verificación</Link>
          <Link to="/registro" className="auth-flow-link auth-flow-link-secondary">Volver al registro</Link>
        </div>
      </section>
    </div>
  );
}
