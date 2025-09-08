// resources/js/Layouts/AdminLayout.jsx (or at top of your Index page)
import React from 'react';
import { usePage } from '@inertiajs/react';

export default function AdminLayout({ children }) {
  const { flash } = usePage().props || {};
  return (
    <div className="container py-3">
      {flash?.success && (
        <div className="alert alert-success" role="alert">{flash.success}</div>
      )}
      {flash?.error && (
        <div className="alert alert-danger" role="alert">{flash.error}</div>
      )}
      {children}
    </div>
  );
}
