// resources/js/layouts/Layout.jsx
import React from 'react';
import Header from '@/Components/Header';
import Footer from '@/Components/Footer';
import { Head } from '@inertiajs/react';

export default function Layout({ children, title = "OtakuUpdates" }) {
  return (
    <>
      <Header />
        <Head title={title} />
          {/* Main content column */}
          <main className="col-lg-12 col-xl-12 p-3">
            {children}
          </main>
      <Footer />
    </>
  );
}
