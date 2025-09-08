// resources/js/pages/Profile/EditProfile.tsx
import React, { FormEvent } from 'react';
import { Link, useForm, usePage } from '@inertiajs/react';

export default function EditProfile() {
  const { props } = usePage<{ user: any }>();
  const user = props.user;

  const { data, setData, post, errors, processing } = useForm({
    name: user.name || '',
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    post(route('profile.update'));
  }

  return (
    <div className="container py-5">
      <h1>Edit Profile</h1>

      {errors.name && (
        <div className="alert alert-danger">{errors.name}</div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label className="form-label">Name</label>
          <input
            type="text"
            className="form-control"
            value={data.name}
            onChange={(e) => setData('name', e.target.value)}
          />
        </div>

        <button type="submit" className="btn btn-primary" disabled={processing}>
          {processing ? 'Saving...' : 'Save'}
        </button>

        <Link href={route('profile.show')} className="btn btn-link ms-3">
          Cancel
        </Link>
      </form>
    </div>
  );
}
