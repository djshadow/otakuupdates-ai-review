import React from 'react';
import { Head } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';

export default function PublicProfile({ user }) {
  return (
    <Layout>
      <Head title={`${user.name} Profile`} />
      <div className="container py-5">
        <h1>{user.name}'s Profile</h1>
        <div>
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              className="rounded-circle"
              style={{ width: '100px', height: '100px' }}
            />
          ) : (
            <div>No Avatar</div>
          )}
        </div>
        <p>Email: {user.email}</p>
        {/* Add additional info, such as registration date, bio, etc. */}
      </div>
    </Layout>
  );
}
