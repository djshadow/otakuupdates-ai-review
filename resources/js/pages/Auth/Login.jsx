// resources/js/Pages/Auth/Login.jsx
import Checkbox from '@/Components/Checkbox';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthLayout from '@/Layouts/AuthLayout';

export default function Login({ status, canResetPassword }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <AuthLayout title="Log in" imageSrc="/images/element/signin.svg">
            {status && (
                <div className="mb-4 text-sm font-medium text-green-600">
                    {status}
                </div>
            )}

            <h1 className="mb-2 h3">Welcome back</h1>
            <p className="mb-4">
                New here?{' '}
                <Link href={route('register')} className="underline text-gray-600 hover:text-gray-900">
                    Create an account
                </Link>
            </p>

            <form onSubmit={submit}>
                <div>
                    <InputLabel htmlFor="email" value="Username or Email" />
                    <TextInput
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        className="form-control mt-1 block w-full"
                        autoComplete="username"
                        isFocused={true}
                        onChange={(e) => setData('email', e.target.value)}
                    />
                    <InputError message={errors.email} className="mt-2" />
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="password" value="Password" />
                    <TextInput
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        className="form-control mt-1 block w-full"
                        autoComplete="current-password"
                        onChange={(e) => setData('password', e.target.value)}
                    />
                    <InputError message={errors.password} className="mt-2" />
                </div>

                <div className="mt-4 mb-3 d-sm-flex justify-content-between">
                    <label className="flex items-center">
                        <Checkbox
                            name="remember"
                            className="form-check-input"
                            checked={data.remember}
                            onChange={(e) => setData('remember', e.target.checked)}
                        />
                        <span className="ms-2 text-sm text-gray-600">Remember me</span>
                    </label>

                    {canResetPassword && (
                        <Link
                            href={route('password.request')}
                            className="text-sm text-gray-600 underline hover:text-gray-900"
                        >
                            Forgot your password?
                        </Link>
                    )}
                </div>

                    <PrimaryButton className="btn btn-primary w-100 mb-0" disabled={processing}>
                        Log in
                    </PrimaryButton>
                    
            </form>

            {/* Divider */}
            <div className="position-relative my-4">
                <hr />
                <p className="small bg-mode position-absolute top-50 start-50 translate-middle px-2">
                    Or sign in with
                </p>
            </div>
            {/* Social Buttons */}
            <div className="vstack gap-3">
                <a href="#" className="btn btn-light mb-0">
                    <i className="fab fa-fw fa-google text-google-icon me-2"></i>Sign in with Google
                </a>
                <a href="#" className="btn btn-light mb-0">
                    <i className="fab fa-fw fa-facebook-f text-facebook me-2"></i>Sign in with Facebook
                </a>
            </div>
            <p className="mt-3 text-center text-sm">
                ©2022{' '}
                <a href="/" target="_blank" rel="noopener noreferrer">
                    OtakuUpdates.
                </a>{' '}
                All rights reserved
            </p>
        </AuthLayout>
    );
}
