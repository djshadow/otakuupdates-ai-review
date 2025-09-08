// resources/js/pages/auth/Register.tsx
import React, { FormEvent } from 'react';
import { Head, useForm, Link } from '@inertiajs/react';
import AuthFormLayout from '@/layouts/AuthFormLayout';

interface RegisterForm {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export default function Register() {
  const { data, setData, post, errors, processing } = useForm<RegisterForm>({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // Submits to route('register.attempt'), which is POST /register
    post(route('register.attempt'));
  }

  return (
    <AuthFormLayout
      pageTitle="Register"
      title="Create new account"
      subtitle={
        <p>
          Already a member? <Link href={route('login')}>Log in</Link>
        </p>
      }
      image="/images/element/signin.svg"
    >
      <Head title="Register" />

      {/* Show server-side errors */}
      {errors.name && <div className="alert alert-danger">{errors.name}</div>}
      {errors.email && <div className="alert alert-danger">{errors.email}</div>}
      {errors.password && <div className="alert alert-danger">{errors.password}</div>}

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label" htmlFor="name">
            Username
          </label>
          <input
            id="name"
            type="text"
            className="form-control"
            value={data.name}
            onChange={(e) => setData('name', e.target.value)}
            disabled={processing}
          />
        </div>

        <div className="mb-3">
          <label className="form-label" htmlFor="email">
            E-mail
          </label>
          <input
            id="email"
            type="email"
            className="form-control"
            value={data.email}
            onChange={(e) => setData('email', e.target.value)}
            disabled={processing}
          />
        </div>

        <div className="mb-3">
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

        <div className="mb-3">
          <label className="form-label" htmlFor="password_confirmation">
            Confirm Password
          </label>
          <input
            id="password_confirmation"
            type="password"
            className="form-control"
            value={data.password_confirmation}
            onChange={(e) => setData('password_confirmation', e.target.value)}
            disabled={processing}
          />
        </div>

        <button type="submit" className="btn btn-primary w-100" disabled={processing}>
          {processing ? 'Creating account...' : 'Register'}
        </button>
      </form>
    </AuthFormLayout>
  );
}
