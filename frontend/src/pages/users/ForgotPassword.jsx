import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../../api/auth';
import './AuthFlow.css';

function getErrorMessage(error) {
  const responseMessage = error?.response?.data?.message;

  if (Array.isArray(responseMessage)) {
    return responseMessage.join(', ');
  }

  return responseMessage || error?.message || 'No fue posible enviar el correo de recuperación.';
}

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const response = await authApi.forgotPassword({
        email: email.trim(),
      });

      const backendMessage = response?.data?.message;
      setSuccess(backendMessage || 'Te enviamos un correo para restablecer tu contraseña.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-flow-page">
      <form className="auth-flow-card" onSubmit={handleSubmit}>
        <h1>Recuperar contraseña</h1>
        <p>Ingresa tu correo para recibir un enlace de recuperación.</p>

        <label htmlFor="email">Correo</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        {error ? <p className="auth-flow-error">{error}</p> : null}
        {success ? <p className="auth-flow-success">{success}</p> : null}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Enviando...' : 'Enviar enlace'}
        </button>

        <div className="auth-flow-actions">
          <Link to="/login" className="auth-flow-link">Volver a iniciar sesión</Link>
          <Link to="/registro" className="auth-flow-link auth-flow-link-secondary">Crear cuenta</Link>
        </div>
      </form>
    </div>
  );
}
