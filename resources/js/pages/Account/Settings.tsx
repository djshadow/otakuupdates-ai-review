import React, { FormEvent } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';

// Inertia page props from the controller
interface UserSettingsProps {
  id: number;
  name: string;
  email: string;
  avatar?: string | null;
  timezone?: string;
  date_format?: string;
  alerts_enabled: boolean;
  privacy_settings?: Record<string, any>;
}

export default function Settings() {
  const { props } = usePage<{ user: UserSettingsProps; success?: string }>();
  const user = props.user;

  // 1. GENERAL SETTINGS FORM
  const { data, setData, post, errors, processing } = useForm({
    name: user.name,
    timezone: user.timezone || '',
    date_format: user.date_format || '',
    alerts_enabled: user.alerts_enabled,
    privacy_settings: user.privacy_settings || {},
  });

  function handleSettingsSubmit(e: FormEvent) {
    e.preventDefault();
    // Submits to account.update
    post(route('account.update'));
  }

  // 2. PASSWORD FORM
  const {
    data: pwdData,
    setData: setPwdData,
    post: postPwd,
    errors: pwdErrors,
    processing: pwdProcessing,
  } = useForm({
    current_password: '',
    new_password: '',
    new_password_confirmation: '',
  });

  function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    postPwd(route('account.password.update'), {
      onFinish: () => setPwdData({
        current_password: '',
        new_password: '',
        new_password_confirmation: '',
      }),
    });
  }

  // 3. AVATAR FORM
  const {
    data: avatarData,
    setData: setAvatarData,
    post: postAvatar,
    errors: avatarErrors,
    processing: avatarProcessing,
  } = useForm({
    avatar: null as File | null,
  });

  function handleAvatarSubmit(e: FormEvent) {
    e.preventDefault();
    postAvatar(route('account.avatar.update'), {
      forceFormData: true, // So it’s sent as multipart/form-data
    });
  }

  return (
    <div className="container py-5">
      <Head title="Account Settings" />

      <h1>Account Settings</h1>

      {/* Flash message */}
      {props.success && <div className="alert alert-success">{props.success}</div>}

      {/* 1. General settings */}
      <section className="mb-5">
        <h2>General Settings</h2>
        <form onSubmit={handleSettingsSubmit}>
          {/* NAME */}
          <div className="mb-3">
            <label className="form-label">Display Name</label>
            <input
              type="text"
              className="form-control"
              value={data.name}
              onChange={(e) => setData('name', e.target.value)}
            />
            {errors.name && <div className="text-danger">{errors.name}</div>}
          </div>

          {/* TIMEZONE */}
          <div className="mb-3">
            <label className="form-label">Time Zone</label>
            <input
              type="text"
              className="form-control"
              value={data.timezone}
              onChange={(e) => setData('timezone', e.target.value)}
            />
            {errors.timezone && <div className="text-danger">{errors.timezone}</div>}
          </div>

          {/* DATE FORMAT */}
          <div className="mb-3">
            <label className="form-label">Date Format</label>
            <input
              type="text"
              className="form-control"
              value={data.date_format}
              onChange={(e) => setData('date_format', e.target.value)}
            />
            {errors.date_format && <div className="text-danger">{errors.date_format}</div>}
          </div>

          {/* ALERTS */}
          <div className="form-check mb-3">
            <input
              type="checkbox"
              className="form-check-input"
              id="alerts_enabled"
              checked={data.alerts_enabled}
              onChange={(e) => setData('alerts_enabled', e.target.checked)}
            />
            <label className="form-check-label" htmlFor="alerts_enabled">
              Enable site alerts?
            </label>
          </div>

          {/* PRIVACY (example) */}
          <div className="mb-3">
            <label className="form-label">Privacy Settings (example JSON)</label>
            <textarea
              className="form-control"
              rows={3}
              value={JSON.stringify(data.privacy_settings, null, 2)}
              onChange={(e) => {
                try {
                  setData('privacy_settings', JSON.parse(e.target.value));
                } catch {
                  // ignore parse errors or show a message
                }
              }}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={processing}>
            {processing ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      </section>

      <hr />

      {/* 2. Password update */}
      <section className="mb-5">
        <h2>Change Password</h2>
        <form onSubmit={handlePasswordSubmit}>
          {/* CURRENT PASSWORD */}
          <div className="mb-3">
            <label className="form-label">Current Password</label>
            <input
              type="password"
              className="form-control"
              value={pwdData.current_password}
              onChange={(e) => setPwdData('current_password', e.target.value)}
            />
            {pwdErrors.current_password && (
              <div className="text-danger">{pwdErrors.current_password}</div>
            )}
          </div>

          {/* NEW PASSWORD */}
          <div className="mb-3">
            <label className="form-label">New Password</label>
            <input
              type="password"
              className="form-control"
              value={pwdData.new_password}
              onChange={(e) => setPwdData('new_password', e.target.value)}
            />
            {pwdErrors.new_password && (
              <div className="text-danger">{pwdErrors.new_password}</div>
            )}
          </div>

          {/* CONFIRM NEW PASSWORD */}
          <div className="mb-3">
            <label className="form-label">Confirm New Password</label>
            <input
              type="password"
              className="form-control"
              value={pwdData.new_password_confirmation}
              onChange={(e) => setPwdData('new_password_confirmation', e.target.value)}
            />
            {pwdErrors.new_password_confirmation && (
              <div className="text-danger">{pwdErrors.new_password_confirmation}</div>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={pwdProcessing}>
            {pwdProcessing ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </section>

      <hr />

      {/* 3. Avatar update */}
      <section>
        <h2>Change Avatar</h2>
        {user.avatar && (
          <div className="mb-3">
            <img
              src={user.avatar}
              alt="Current Avatar"
              style={{ width: '80px', height: '80px', borderRadius: '50%' }}
            />
          </div>
        )}
        <AvatarForm />
      </section>
    </div>
  );
}

/**
 * A small child component for avatar upload 
 * (just to separate logic).
 */
function AvatarForm() {
  const {
    data,
    setData,
    post,
    errors,
    processing,
  } = useForm<{ avatar: File | null }>({ avatar: null });

  function handleAvatarSubmit(e: FormEvent) {
    e.preventDefault();
    post(route('account.avatar.update'), {
      forceFormData: true,
    });
  }

  return (
    <form onSubmit={handleAvatarSubmit}>
      <div className="mb-3">
        <label className="form-label">Select new avatar</label>
        <input
          type="file"
          className="form-control"
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              setData('avatar', e.target.files[0]);
            }
          }}
        />
        {errors.avatar && <div className="text-danger">{errors.avatar}</div>}
      </div>
      <button type="submit" className="btn btn-primary" disabled={processing}>
        {processing ? 'Uploading...' : 'Upload Avatar'}
      </button>
    </form>
  );
}
