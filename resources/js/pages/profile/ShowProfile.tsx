// resources/js/pages/Profile/ShowProfile.tsx
import React from 'react';
import { Link, usePage } from '@inertiajs/react';

export default function ShowProfile() {
  const { props } = usePage<{ user: any; }>();
  const user = props.user;

  return (
    <div className="container py-5">
      <h1>Profile</h1>
      <p>Name: {user.name}</p>
      <p>Email: {user.email}</p>
      {user.avatar && (
        <img src={user.avatar} alt="Avatar" style={{ width: '80px', height: '80px' }} />
      )}

      <Link href={route('profile.edit')} className="btn btn-outline-secondary mt-3">
        Edit Profile
      </Link>
    </div>
  );
}
