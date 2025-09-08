import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

export default function Edit({ user }) {
  const [activeTab, setActiveTab] = useState('personal'); 
  // e.g. 'personal', 'site', 'alerts', 'password'

  return (
    <Layout>
      <Head title="Account Settings" />
      <div className="container py-5">
        <h1>Account Settings</h1>
        
        {/* Nav Tabs */}
        <ul className="nav nav-tabs">
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === 'personal' ? 'active' : ''}`}
              onClick={() => setActiveTab('personal')}
            >
              Personal Details
            </button>
          </li>
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === 'site' ? 'active' : ''}`}
              onClick={() => setActiveTab('site')}
            >
              Site Settings
            </button>
          </li>
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === 'alerts' ? 'active' : ''}`}
              onClick={() => setActiveTab('alerts')}
            >
              Alert Preferences
            </button>
          </li>
          <li className="nav-item">
            <button
              className={`nav-link ${activeTab === 'password' ? 'active' : ''}`}
              onClick={() => setActiveTab('password')}
            >
              Password
            </button>
          </li>
        </ul>

        {/* Tab Content */}
        <div className="tab-content p-3 border border-top-0">
          {activeTab === 'personal' && <PersonalForm user={user} />}
          {activeTab === 'site' && <SiteSettingsForm user={user} />}
          {activeTab === 'alerts' && <AlertPreferencesForm user={user} />}
          {activeTab === 'password' && <PasswordForm />}
        </div>
      </div>
    </Layout>
  );
}

// 1) Personal Details Form
function PersonalForm({ user }) {
  const { data, setData, post, progress, errors, processing } = useForm({
    _method: 'patch',   // Because we call route('profile.update') with PATCH
    name: user.name,
    avatar: null,
    date_format: user.date_format,
    timezone: user.timezone,
  });

  function handleSubmit(e) {
    e.preventDefault();
    post(route('profile.update')); 
    // This calls the update() method in ProfileController
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="mb-3">
        <label>Username</label>
        <input
          type="text"
          className="form-control"
          value={data.name}
          onChange={(e) => setData('name', e.target.value)}
        />
        {errors.name && <div className="text-danger">{errors.name}</div>}
      </div>

      <div className="mb-3">
        <label>Avatar <small>200x200 pixels is recommended</small></label>
        <input
          type="file"
          className="form-control"
          onChange={(e) => setData('avatar', e.target.files[0])}
        />
        {errors.avatar && <div className="text-danger">{errors.avatar}</div>}
        {data.avatar && <p>File selected: {data.avatar.name}</p>}
      </div>

      <div className="mb-3">
        <label>Date Format</label>
        <select
          className="form-select"
          value={data.date_format}
          onChange={(e) => setData('date_format', e.target.value)}
        >
          <option value="03/05/25">03/05/25</option>
          <option value="2025-03-05">2025-03-05</option>
          {/* etc. */}
        </select>
      </div>

      <div className="mb-3">
        <label>Time Zone</label>
        <select
          className="form-select"
          value={data.timezone}
          onChange={(e) => setData('timezone', e.target.value)}
        >
          <option value="GMT">GMT</option>
          <option value="GMT+1">GMT+1</option>
          <option value="GMT-5">GMT-5</option>
          {/* etc. */}
        </select>
      </div>

      <button type="submit" className="btn btn-primary" disabled={processing}>
        {processing ? 'Saving...' : 'Save Settings'}
      </button>
    </form>
  );
}

// 2) Site Settings Form (placeholder)
function SiteSettingsForm({ user }) {
  return (
    <div>
      <h3>Site Settings</h3>
      <p>Placeholder for site-related preferences.</p>
      {/* e.g. theme, language, etc. */}
    </div>
  );
}

// 3) Alert Preferences Form (placeholder)
function AlertPreferencesForm({ user }) {
  return (
    <div>
      <h3>Alert Preferences</h3>
      <p>Placeholder for email notifications, push notifications, etc.</p>
    </div>
  );
}

// 4) Password Form
function PasswordForm() {
  const { data, setData, post, errors, processing } = useForm({
    _method: 'patch',  // If using a separate route, you might do a post/patch with route('profile.update.password')
    current_password: '',
    new_password: '',
    new_password_confirmation: '',
  });

  function handleSubmit(e) {
    e.preventDefault();
    // If you have a separate route for password:
    // post(route('profile.update.password'));
    // If you're using the same route('profile.update'), you'd handle it differently in the controller
    post(route('profile.update.password'));
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="mb-3">
        <label>Current Password</label>
        <input
          type="password"
          className="form-control"
          value={data.current_password}
          onChange={(e) => setData('current_password', e.target.value)}
        />
        {errors.current_password && <div className="text-danger">{errors.current_password}</div>}
      </div>

      <div className="mb-3">
        <label>New Password</label>
        <input
          type="password"
          className="form-control"
          value={data.new_password}
          onChange={(e) => setData('new_password', e.target.value)}
        />
        {errors.new_password && <div className="text-danger">{errors.new_password}</div>}
      </div>

      <div className="mb-3">
        <label>Confirm New Password</label>
        <input
          type="password"
          className="form-control"
          value={data.new_password_confirmation}
          onChange={(e) => setData('new_password_confirmation', e.target.value)}
        />
        {errors.new_password_confirmation && (
          <div className="text-danger">{errors.new_password_confirmation}</div>
        )}
      </div>

      <button type="submit" className="btn btn-primary" disabled={processing}>
        {processing ? 'Updating...' : 'Update Password'}
      </button>
    </form>
  );
}
