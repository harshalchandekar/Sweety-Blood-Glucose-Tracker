import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { InputField, Label, BtnPrimary, BtnSecondary } from '../components/InputField';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login, error } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login({ email, password });
      // AuthContext handles token storage and navigation
    } catch (err) {
      // Error handled in AuthContext
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-white rounded-xl border border-gray-200 p-8 max-w-md w-full shadow-lg">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">Login</h2>
      {error && <p className="text-red-600 mb-4 text-center">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="email">Email</Label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
            required
            aria-describedby="email-help"
          />
          <p id="email-help" className="text-sm text-gray-500">
            Enter your email address
          </p>
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field"
            required
          />
        </div>
        <button
          type="submit"
          className="w-full btn-primary py-2"
          disabled={submitting}
        >
          {submitting ? 'Logging in...' : 'Login'}
        </button>
        <p className="text-center text-sm text-gray-500">
          Don't have an account?{' '}
          <a
            href="/register"
            style={{ textDecoration: 'none', color: 'inherit' }}
          >
            Register
          </a>
        </p>
      </form>
    </section>
  );
};

export default Login;