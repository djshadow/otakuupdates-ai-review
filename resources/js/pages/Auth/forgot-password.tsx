// resources/js/pages/auth/ForgotPassword.tsx
import React, { FormEvent } from 'react';
import { Head, useForm, Link } from '@inertiajs/react';
import AuthFormLayout from '@/layouts/AuthFormLayout';

export default function ForgotPassword({ status }: { status?: string }) {
  const { data, setData, post, errors, processing } = useForm({
    email: '',
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // Named route: password.email -> POST /forgot-password
    post(route('password.email'));
  }

  return (
    <AuthFormLayout
      pageTitle="Forgot password"
      title="Forgot password?"
      subtitle="Enter the email address associated with your account."
      image="/images/element/forgot-pass.svg"
    >
      <Head title="Forgot password" />

      {status === 'reset-link-sent' && (
        <div className="alert alert-success">Check your email for the reset link!</div>
      )}
      {errors.email && <div className="alert alert-danger">{errors.email}</div>}

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label" htmlFor="email">
            Email or Username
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

        <button type="submit" className="btn btn-primary w-100" disabled={processing}>
          {processing ? 'Sending...' : 'Get New Password'}
        </button>
      </form>

      <div className="mt-3">
        <Link href={route('login')}>Back to login</Link>
      </div>
    </AuthFormLayout>
  );
}
