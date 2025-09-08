import React, { useState } from 'react';
import { Link } from '@inertiajs/react';

export default function ReadingListManager({ series, userSeriesStatus }) {
  const [status, setStatus] = useState(userSeriesStatus || '');
  const listDisplayNames = {
    plan_to_read: 'Plan to Read',
    reading: 'Reading',
    completed: 'Completed',
    on_hold: 'On-Hold',
    dropped: 'Dropped',
    plan_to_watch: 'Plan to Watch',
    watching: 'Watching'
  };
  const possibleStatuses = Object.keys(listDisplayNames);

  const handleChange = (e) => {
    const newStatus = e.target.value;
    setStatus(newStatus);
    // TODO: Implement API call (using axios or Inertia’s useForm) to update reading list status.
  };

  const handleRemove = () => {
    setStatus('');
    // TODO: Implement API call to remove series from reading list.
  };

  return (
    <div className="card bg-light rounded p-3 mb-4">
      {status ? (
        <div className="d-flex align-items-center">
          <i className="fas fa-book-reader me-2"></i>
          <span className="me-2">
            Currently in{' '}
            <Link href={`/user-list/?list=${status}`} className="text-decoration-underline">
              {listDisplayNames[status]}
            </Link>{' '}
            list.
          </span>
          {possibleStatuses.filter(s => s !== status).length > 0 ? (
            <>
              <span className="me-2">Move to...</span>
              <select className="form-select form-select-sm" value={status} onChange={handleChange}>
                <option value="">Select...</option>
                {possibleStatuses
                  .filter(s => s !== status)
                  .map(s => (
                    <option key={s} value={s}>
                      {listDisplayNames[s]}
                    </option>
                  ))}
              </select>
            </>
          ) : (
            <span className="me-2">No other lists available to move.</span>
          )}
          <button className="btn btn-sm btn-danger ms-2" onClick={handleRemove}>
            <i className="fas fa-trash-alt"></i> Remove
          </button>
        </div>
      ) : (
        <div className="d-flex align-items-center">
          <img
            src="/assets/images/addme.png"
            alt="Add series"
            width="20"
            height="20"
            className="me-2"
          />
          <span className="me-2">Add series to...</span>
          <select className="form-select form-select-sm" value={status} onChange={handleChange}>
            <option value="">Select status</option>
            {possibleStatuses.map(s => (
              <option key={s} value={s}>
                {listDisplayNames[s]}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
