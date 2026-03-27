import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { usersApi } from '../../api/users';
import { useAuth } from '../../context/useAuth';
import './Register.css';

function getErrorMessage(error) {
  const responseMessage = error?.response?.data?.message;

  if (Array.isArray(responseMessage)) {
    return responseMessage.join(', ');
  }

  return responseMessage || error?.message || 'No fue posible completar el registro.';
}

export default function Register() {
  const { isAuthenticated, isLoading } = useAuth();

  const [form, setForm] = useState({
    companyOrPersonName: '',
    nit: '',
    address: '',
    email: '',
    username: '',
    phone: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      await usersApi.createClient({
        ...form,
        companyOrPersonName: form.companyOrPersonName.trim(),
        nit: form.nit.trim(),
        address: form.address.trim(),
        email: form.email.trim(),
        username: form.username.trim(),
        phone: form.phone.trim(),
      });

      setSuccess('Registro completado. Revisa tu correo para verificar tu cuenta y definir contraseña inicial.');
      setForm({
        companyOrPersonName: '',
        nit: '',
        address: '',
        email: '',
        username: '',
        phone: '',
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="register-page">
      <form className="register-card" onSubmit={handleSubmit}>
        <h1>Crear cuenta de cliente</h1>
        <p>Completa tus datos para registrarte en PHARM – USAC.SA.</p>

        <label htmlFor="companyOrPersonName">Nombre / Empresa</label>
        <input
          id="companyOrPersonName"
          name="companyOrPersonName"
          type="text"
          value={form.companyOrPersonName}
          onChange={handleChange}
          required
        />

        <label htmlFor="nit">NIT</label>
        <input
          id="nit"
          name="nit"
          type="text"
          value={form.nit}
          onChange={handleChange}
          required
        />

        <label htmlFor="address">Dirección</label>
        <input
          id="address"
          name="address"
          type="text"
          value={form.address}
          onChange={handleChange}
          required
        />

        <label htmlFor="email">Correo</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={handleChange}
          required
        />

        <label htmlFor="username">Usuario</label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          value={form.username}
          onChange={handleChange}
          required
        />

        <label htmlFor="phone">Teléfono (8 dígitos)</label>
        <input
          id="phone"
          name="phone"
          type="text"
          inputMode="numeric"
          pattern="\d{8}"
          maxLength={8}
          value={form.phone}
          onChange={handleChange}
          required
        />

        {error ? <div className="register-error">{error}</div> : null}
        {success ? <div className="register-success">{success}</div> : null}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Registrando...' : 'Registrarme'}
        </button>

        <p className="register-footer">
          ¿Ya tienes cuenta? <Link to="/login">Iniciar sesión</Link>
        </p>
      </form>
    </div>
  );
}
