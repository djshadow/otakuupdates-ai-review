// resources/js/Pages/Admin/Sources/Create.jsx
import React from 'react';
import { router } from '@inertiajs/react';
import SourceForm from './SourceForm';

export default function Create({ seriesOptions = [], groupOptions = [] }) {
  const handleSubmit = (payload) => {
    router.post('/admin/sources', payload, {
      onSuccess: () => router.visit('/admin/sources', { replace: true }),
    });
  };

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h1 className="h3 mb-0">New Source</h1>
      </div>
      <SourceForm
        mode="create"
        initial={{}}               // defaults are inside the form
        seriesOptions={seriesOptions}
        groupOptions={groupOptions}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
