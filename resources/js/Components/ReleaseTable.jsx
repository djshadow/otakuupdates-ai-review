const ReleaseTable = ({ releases, currentPage, totalPages, onPageChange }) => {
  return (
    <div className="overflow-x-auto bg-white rounded shadow-sm">
      <table className="w-full text-left border-collapse">
        {/* Table Header */}
        <thead className="bg-gray-100 text-gray-800">
          <tr>
            <th className="py-2 px-3 font-bold">Title</th>
            <th className="py-2 px-3 font-bold">Release</th>
            <th className="py-2 px-3 font-bold">Group</th>
          </tr>
        </thead>
        <tbody>
          {releases.map((item, idx) => (
            <tr key={item.id} className={idx % 2 ? 'bg-gray-50' : 'bg-white'}>
              <td className="py-2 px-3">
                {item.seriesSlug ? (
                  <a href={`/series/${item.seriesSlug}`} className="text-blue-600 hover:underline">
                    {item.title}
                  </a>
                ) : item.title}
              </td>
              <td className="py-2 px-3">
                {item.releaseUrl ? (
                  <a href={item.releaseUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                    {item.release}
                  </a>
                ) : item.release}
              </td>
              <td className="py-2 px-3">
                {item.groupSlug ? (
                  <a href={`/group/${item.groupSlug}`} className="text-blue-600 hover:underline">
                    {item.group}
                  </a>
                ) : item.group}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Pagination Controls */}
      <div className="flex items-center justify-center gap-2 my-4">
        <button 
          onClick={() => onPageChange(currentPage - 1)} 
          disabled={currentPage === 1}
          className="px-3 py-1 rounded border bg-gray-100 disabled:opacity-50"
        >
          &laquo; Prev
        </button>
        {/* Page number buttons */}
        {[...Array(totalPages)].map((_, i) => {
          const page = i + 1;
          return (
            <button 
              key={page} 
              onClick={() => onPageChange(page)}
              className={`px-3 py-1 rounded border ${page === currentPage ? 'bg-blue-500 text-white' : 'bg-gray-100 hover:bg-gray-200'}`}
            >
              {page}
            </button>
          );
        })}
        <button 
          onClick={() => onPageChange(currentPage + 1)} 
          disabled={currentPage === totalPages}
          className="px-3 py-1 rounded border bg-gray-100 disabled:opacity-50"
        >
          Next &raquo;
        </button>
      </div>
    </div>
  );
};

export default ReleaseTable;
