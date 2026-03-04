import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../../api/auth';
import './AuthFlow.css';

function getErrorMessage(error) {
  const responseMessage = error?.response?.data?.message;

  if (Array.isArray(responseMessage)) {
    return responseMessage.join(', ');
  }

  return responseMessage || error?.message || 'No fue posible reenviar el correo para configurar contraseña.';
}

export default function ResendPasswordSetup() {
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
      const response = await authApi.resendPasswordSetup({
        email: email.trim(),
      });

      const backendMessage = response?.data?.message;
      setSuccess(backendMessage || 'Correo reenviado. Revisa tu bandeja para configurar la contraseña inicial.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-flow-page">
      <form className="auth-flow-card" onSubmit={handleSubmit}>
        <h1>Reenviar correo de contraseña inicial</h1>
        <p>Ingresa tu correo y te enviaremos un nuevo enlace para configurar tu contraseña inicial.</p>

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
          {submitting ? 'Enviando...' : 'Reenviar correo'}
        </button>

        <div className="auth-flow-actions">
          <Link to="/login" className="auth-flow-link">Ir a iniciar sesión</Link>
          <Link to="/registro" className="auth-flow-link auth-flow-link-secondary">Volver al registro</Link>
        </div>
      </form>
    </div>
  );
}
