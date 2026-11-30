import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { InputField, Label, BtnPrimary } from '../components/InputField';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { register, error } = useAuth();
  const [errorState, setErrorState] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    // Client-side validation
    if (!name.trim()) {
      setErrorState('Please enter a name.');
      setSubmitting(false);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrorState('Please enter an email.');
      setSubmitting(false);
      return;
    }

    try {
      const result = await register({ name, email, password });
      if (result.success) {
        setErrorState(null);
      } else {
        setErrorState(result.message || 'Registration failed');
      }
    } catch (err) {
      setErrorState(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-white rounded-xl border border-gray-200 p-8 max-w-md w-full shadow-lg">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">Register</h2>
      {errorState && <p className="text-red-600 mb-4 text-center">{errorState}</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="name">Name</Label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input-field"
            required
          />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
            required
          />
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
            minLength={6}
          />
        </div>
        <button
          type="submit"
          className="w-full btn-primary py-2"
          disabled={submitting}
        >
          {submitting ? 'Registering...' : 'Register'}
        </button>
        <p className="text-center text-sm text-gray-500">
          Already have an account?{' '}
          <a
            href="/login"
            style={{ textDecoration: 'none', color: 'inherit' }}
          >
            Login
          </a>
        </p>
      </form>
    </section>
  );
};

export default Register;