import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import API from '../services/api';
import AuthLayout from '../components/AuthLayout';
import GoogleButton from '../components/GoogleButton';

const field =
  'mb-3 flex items-center gap-3 rounded-full bg-white px-5 py-3.5 ring-1 ring-sand focus-within:ring-moss';

function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await API.post('/auth/login', form);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      navigate(res.data.user.role === 'admin' ? '/admin' : '/');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong.');
    }
  };

  return (
    <AuthLayout>
      <h1 className="font-display text-3xl font-bold text-espresso">Welcome back!</h1>
      <p className="mb-6 mt-1 text-latte">Log in to continue your Lunan journey.</p>

      {error && (
        <p className="mb-4 rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-600 ring-1 ring-red-100">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit}>
        <label className={field}>
          <Mail size={18} className="shrink-0 text-latte" />
          <input
            name="email"
            type="email"
            placeholder="Email address"
            value={form.email}
            onChange={handleChange}
            className="w-full bg-transparent text-sm outline-none placeholder:text-latte/70"
          />
        </label>

        <label className={`${field} mb-6`}>
          <Lock size={18} className="shrink-0 text-latte" />
          <input
            name="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            className="w-full bg-transparent text-sm outline-none placeholder:text-latte/70"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="shrink-0 text-latte hover:text-espresso"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </label>

        <button className="flex w-full items-center justify-center gap-2 rounded-full bg-moss py-3.5 text-sm font-semibold text-white transition hover:bg-moss-dark">
          Log in <ArrowRight size={16} />
        </button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-latte">
        <span className="h-px flex-1 bg-sand" />
        or
        <span className="h-px flex-1 bg-sand" />
      </div>

      <GoogleButton mode="login" onError={setError} />

      <p className="mt-6 text-center text-sm text-latte">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="font-semibold text-moss underline">
          Sign up
        </Link>
      </p>
    </AuthLayout>
  );
}

export default Login;