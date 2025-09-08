// resources/js/pages/auth/ResetPassword.tsx
import React, { FormEvent } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AuthFormLayout from '@/layouts/AuthFormLayout';

interface ResetPasswordProps {
  token: string;
  email: string;
}

export default function ResetPassword({ token, email }: ResetPasswordProps) {
  const { data, setData, post, errors, processing } = useForm({
    token,
    email,
    password: '',
    password_confirmation: '',
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // Named route: password.store -> POST /reset-password
    post(route('password.store'));
  }

  return (
    <AuthFormLayout
      pageTitle="Reset Password"
      title="Reset your password"
      subtitle="Choose a new password below."
      image="/images/element/forgot-pass.svg"
    >
      <Head title="Reset password" />

      {errors.email && <div className="alert alert-danger">{errors.email}</div>}
      {errors.password && <div className="alert alert-danger">{errors.password}</div>}

      <form onSubmit={handleSubmit}>
        <input type="hidden" name="token" value={data.token} />

        <div className="mb-3">
          <label htmlFor="email" className="form-label">
            E-mail
          </label>
          <input
            id="email"
            type="email"
            className="form-control"
            value={data.email}
            readOnly
            onChange={(e) => setData('email', e.target.value)}
          />
        </div>

        <div className="mb-3">
          <label htmlFor="password" className="form-label">
            New Password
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
          <label htmlFor="password_confirmation" className="form-label">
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
          {processing ? 'Resetting...' : 'Reset Password'}
        </button>
      </form>
    </AuthFormLayout>
  );
}
