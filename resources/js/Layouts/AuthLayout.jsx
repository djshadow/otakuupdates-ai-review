// resources/js/Layouts/AuthLayout.jsx
import React from 'react';
import { Head, Link } from '@inertiajs/react';

export default function AuthLayout({ children, title, imageSrc, logoSrc = "/images/logo.png" }) {
    return (
        <>
            <Head title={title} />
            <main>
                <section className="vh-xxl-100">
                    <div className="container h-100 d-flex px-0 px-sm-4">
                        <div className="row justify-content-center align-items-center m-auto">
                            <div className="col-12">
                                <div className="bg-mode shadow rounded-3 overflow-hidden">
                                    <div className="row g-0">
                                        {/* Left Column: Vector Image */}
                                        <div className="col-lg-6 d-md-flex align-items-center order-2 order-lg-1">
                                            <div className="p-3 p-lg-5">
                                                <img src={imageSrc} alt="Illustration" />
                                            </div>
                                            <div className="vr opacity-1 d-none d-lg-block"></div>
                                        </div>
                                        {/* Right Column: Form & Content */}
                                        <div className="col-lg-6 order-1">
                                            <div className="p-4 p-sm-7">
                                                <Link href="/">
                                                    <img className="h-50px mb-4" src={logoSrc} alt="Logo" />
                                                </Link>
                                                {children}
                                            </div>
                                        </div>
                                    </div> {/* end row */}
                                </div> {/* end bg-mode shadow */}
                            </div>
                        </div>
                    </div>
                </section>
            </main>
        </>
    );
}
