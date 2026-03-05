import { useEffect, useState } from 'react';
import { usersApi } from '../../api/users';
import Alert from '../../components/ui/Alert';
import Button from '../../components/ui/Button';
import { useAuth } from '../../context/useAuth';
import '../../styles/pages.css';

const INITIAL_FORM = {
  username: '',
  email: '',
  phone: '',
  address: '',
  nit: '',
};

function resolveApiData(response) {
  return response?.data?.data ?? response?.data ?? {};
}

function getErrorMessage(error) {
  const responseMessage = error?.response?.data?.message;

  if (Array.isArray(responseMessage)) {
    return responseMessage.join(', ');
  }

  return responseMessage || error?.message || 'No fue posible procesar la solicitud.';
}

export default function ClientProfile() {
  const { updateUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);

  const isInternalUser = profile?.user_type && profile.user_type !== 'CLIENT';

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        setError('');

        const response = await usersApi.getProfile();
        const data = resolveApiData(response);

        setProfile(data);
        setForm({
          username: data.username ?? '',
          email: data.email ?? '',
          phone: data.phone ?? '',
          address: data.address ?? '',
          nit: data.nit ?? '',
        });
        updateUser(data);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [updateUser]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const payload = isInternalUser
        ? {
            email: form.email.trim(),
            phone: form.phone.trim(),
            address: form.address.trim(),
          }
        : {
            username: form.username.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
            address: form.address.trim(),
            nit: form.nit.trim(),
          };

      const response = await usersApi.updateProfile(payload);
      const data = resolveApiData(response);

      setProfile(data);
      setForm({
        username: data.username ?? '',
        email: data.email ?? '',
        phone: data.phone ?? '',
        address: data.address ?? '',
        nit: data.nit ?? '',
      });
      updateUser(data);
      setSuccess(response?.data?.message || 'Perfil actualizado correctamente.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div>Cargando perfil...</div>;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Mi perfil</h1>
          <p>
            {isInternalUser
              ? 'Para usuarios internos solo puedes actualizar correo, teléfono y dirección'
              : 'Administra tu información de cliente'}
          </p>
        </div>
      </div>

      {error ? <Alert type="error">{error}</Alert> : null}
      {success ? <Alert type="success">{success}</Alert> : null}

      <form className="page-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="username">Usuario</label>
          <input
            id="username"
            name="username"
            type="text"
            value={form.username}
            onChange={handleChange}
            required={!isInternalUser}
            disabled={isInternalUser}
          />
        </div>

        <div className="form-group">
          <label htmlFor="email">Correo</label>
          <input
            id="email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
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
        </div>

        <div className="form-group">
          <label htmlFor="address">Dirección</label>
          <input
            id="address"
            name="address"
            type="text"
            value={form.address}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="nit">NIT</label>
          <input
            id="nit"
            name="nit"
            type="text"
            value={form.nit}
            onChange={handleChange}
            required={!isInternalUser}
            disabled={isInternalUser}
          />
        </div>

        {profile ? (
          <p className="profile-status-text">
            Estado: {profile.status} · Correo verificado: {profile.emailVerified ? 'Sí' : 'No'}
          </p>
        ) : null}

        <div className="form-actions">
          <Button type="submit" disabled={saving}>
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </Button>
        </div>
      </form>
    </div>
  );
}
