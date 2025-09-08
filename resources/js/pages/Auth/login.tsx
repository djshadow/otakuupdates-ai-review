// resources/js/pages/auth/Login.tsx
import React, { FormEvent } from 'react';
import { Head, useForm, Link } from '@inertiajs/react'; // Import Link for SPA nav
import AuthFormLayout from '@/layouts/AuthFormLayout';

interface LoginForm {
  email: string;
  password: string;
  remember: boolean;
}

export default function Login() {
  const { data, setData, post, errors, processing } = useForm<LoginForm>({
    email: '',
    password: '',
    remember: false,
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // Submits form to route('login.attempt'), which is POST /login
    post(route('login.attempt'));
  }

  return (
    <AuthFormLayout
      pageTitle="Login"
      title="Welcome back"
      subtitle={
        <p>
          New here? <Link href={route('register')}>Create an account</Link>
        </p>
      }
      image="/images/element/signin.svg"
    >
      <Head title="Login" />

      {/* Show errors if needed */}
      {errors.email && <div className="alert alert-danger">{errors.email}</div>}
      {errors.password && <div className="alert alert-danger">{errors.password}</div>}

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label" htmlFor="email">
            Username or E-mail
          </label>
          <input
            id="email"
            type="text"
            className="form-control"
            value={data.email}
            onChange={(e) => setData('email', e.target.value)}
            disabled={processing}
          />
        </div>

        <div className="mb-3 position-relative">
          <label className="form-label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            className="form-control"
            value={data.password}
            onChange={(e) => setData('password', e.target.value)}
            disabled={processing}
          />
        </div>

        <div className="mb-3 d-sm-flex justify-content-between">
          <div>
            <input
              id="remember"
              type="checkbox"
              className="form-check-input"
              checked={data.remember}
              onChange={(e) => setData('remember', e.target.checked)}
              disabled={processing}
            />
            <label className="form-check-label ms-1" htmlFor="remember">
              Remember Me
            </label>
          </div>
          <Link href={route('password.request')}>Forgot password?</Link>
        </div>

        <button type="submit" className="btn btn-primary w-100" disabled={processing}>
          {processing ? 'Logging in...' : 'Log In'}
        </button>
      </form>

      <div className="position-relative my-4">
        <hr />
        <p className="small bg-mode position-absolute top-50 start-50 translate-middle px-2">
          Or sign in with
        </p>
      </div>
      <div className="vstack gap-3">
        <a href="#" className="btn btn-light mb-0">
          <i className="fab fa-google text-google-icon me-2"></i>Sign in with Google
        </a>
        <a href="#" className="btn btn-light mb-0">
          <i className="fab fa-facebook-f text-facebook me-2"></i>Sign in with Facebook
        </a>
      </div>
    </AuthFormLayout>
  );
}
