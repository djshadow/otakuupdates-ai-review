// resources/js/Pages/Group/Index.jsx
import React from 'react';
import { Head, Link } from '@inertiajs/react';
import Layout from '@/Layouts/Layout';
import OffcanvasSidebar from '@/Components/OffcanvasSidebar';

// Helper: Split an array into n nearly equal chunks
const chunkArray = (arr, n) => {
  const chunks = [];
  const chunkSize = Math.ceil(arr.length / n);
  for (let i = 0; i < arr.length; i += chunkSize) {
    chunks.push(arr.slice(i, i + chunkSize));
  }
  return chunks;
};

export default function Index({ GroupList }) {
  // GroupList.data should be an array of group objects with properties such as name/title and a URL.
  // If your backend paginates, you might have GroupList.links and GroupList.meta as well.
  const groups = GroupList.data || [];
  const columns = chunkArray(groups, 3); // Split into 3 columns

  return (
    <Layout>
      <Head title="Groups Archive" />
      {/* Breadcrumb */}
      <nav aria-label="breadcrumb" className="mb-4">
        <ol className="breadcrumb breadcrumb-dots justify-content-center">
          <li className="breadcrumb-item">
            <Link href="/">Home</Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            Groups
          </li>
        </ol>
      </nav>

      <section className="pt-0">
        <div className="container" data-sticky-contaianer>
          <div className="row g-4 g-sm-5">

            <div className="mx-auto text-center mb-6">
              <p className="text-sm italic">
                Otaku Updates is currently tracking all groups listed on this page. If your group isn't listed, please add it at{' '}
                <a href="//www.otakuupdates.com/translation-group-portal" className="underline text-blue-500">
                  Add Group
                </a>.
              </p>
            </div>

            <div className="col-lg-9 col-xl-9">
              {/* Groups List in Three Columns */}
              <div className="flex flex-wrap -mx-2">
                {columns.map((col, index) => (
                  <div key={index} className="w-full md:w-1/3 px-2 mb-4">
                    <ul className="group-list space-y-1">
                      {col.map((group) => (
                        <li key={group.id}>
                          <Link href={route('group.show', group.slug)} className="text-blue-500 underline">
                            {group.name || group.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {GroupList.links && (
                <div className="mt-6">
                  {/* You may use a custom pagination component here or render the raw links */}
                  <div dangerouslySetInnerHTML={{ __html: GroupList.links }} />
                </div>
              )}
              
            </div>

            {/* Sidebar */}
            <OffcanvasSidebar />

          </div>
        </div>
      </section>
    </Layout>
  );
}
