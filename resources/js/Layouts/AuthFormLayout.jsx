// resources/js/Layouts/AuthFormLayout.jsx
import React from 'react';
import { Head, Link } from '@inertiajs/react';

export default function AuthFormLayout({
  title,
  subtitle,
  image,
  children,
  pageTitle,
}) {
  return (
    <>
      {/* Optional <Head> for controlling <title> */}
      {pageTitle && <Head title={pageTitle} />}

      <main>
        <section className="vh-xxl-100">
          <div className="container h-100 d-flex px-0 px-sm-4">
            <div className="row justify-content-center align-items-center m-auto">
              <div className="col-12">
                <div className="bg-mode shadow rounded-3 overflow-hidden">
                  <div className="row g-0">
                    {/* Left column / image */}
                    <div className="col-lg-6 d-md-flex align-items-center order-2 order-lg-1">
                      <div className="p-3 p-lg-5">
                        {image && <img src={image} alt="Auth illustration" />}
                      </div>
                      <div className="vr opacity-1 d-none d-lg-block"></div>
                    </div>

                    {/* Right column / form */}
                    <div className="col-lg-6 order-1">
                      <div className="p-4 p-sm-7">
                        {/* Logo */}
                        <Link href="/">
                          <img
                            className="h-50px mb-4"
                            src="/images/logo.png"
                            alt="Logo"
                          />
                        </Link>
                        {/* Title & Subtitle */}
                        {title && <h1 className="mb-2 h3">{title}</h1>}
                        {subtitle && <div className="mb-3">{subtitle}</div>}

                        {/* Main form section */}
                        <div className="mt-4 text-start">{children}</div>
                      </div>
                    </div>
                    {/* End columns */}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
