import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthLayout from '@/Layouts/AuthLayout';

export default function Register({ redirect: redirectProp }) {
    const fromSearch = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '').get('redirect') || '';
    const currentPath = typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/';
    const initialRedirect = redirectProp || fromSearch || currentPath;

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        redirect: initialRedirect,
    });

    const submit = (e) => {
        e.preventDefault();
        post(route('register'), {
            preserveScroll: true,
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    const loginHref = `${route('login')}?redirect=${encodeURIComponent(data.redirect)}`;

    return (
        <AuthLayout title="Register" imageSrc="/images/element/signin.svg">
            <Head title="Register" />

            <h1 className="mb-2 h3">Create new account</h1>
            <p className="mb-4">
                Already registered?{' '}
                <Link href={loginHref} className="underline text-gray-600 hover:text-gray-900" preserveScroll>
                    Log in
                </Link>
            </p>

            <form onSubmit={submit}>
                <input type="hidden" name="redirect" value={data.redirect} />

                <div>
                    <InputLabel htmlFor="name" value="Name" />
                    <TextInput
                        id="name"
                        name="name"
                        value={data.name}
                        className="form-control mt-1 block w-full"
                        autoComplete="name"
                        isFocused={true}
                        onChange={(e) => setData('name', e.target.value)}
                        required
                    />
                    <InputError message={errors.name} className="mt-2" />
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="email" value="Email" />
                    <TextInput
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        className="form-control mt-1 block w-full"
                        autoComplete="username"
                        onChange={(e) => setData('email', e.target.value)}
                        required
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
                        autoComplete="new-password"
                        onChange={(e) => setData('password', e.target.value)}
                        required
                    />
                    <InputError message={errors.password} className="mt-2" />
                </div>

                <div className="mt-4">
                    <InputLabel htmlFor="password_confirmation" value="Confirm Password" />
                    <TextInput
                        id="password_confirmation"
                        type="password"
                        name="password_confirmation"
                        value={data.password_confirmation}
                        className="form-control mt-1 block w-full"
                        autoComplete="new-password"
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        required
                    />
                    <InputError message={errors.password_confirmation} className="mt-2" />
                </div>

                <PrimaryButton className="btn btn-primary w-100 mb-0" disabled={processing}>
                    Register
                </PrimaryButton>
            </form>

            <div className="position-relative my-4">
                <hr />
                <p className="small position-absolute top-50 start-50 translate-middle bg-mode px-1 px-sm-2">
                    Or sign up with
                </p>
            </div>
            <div className="vstack gap-3">
                <a href="#" className="btn btn-light mb-0">
                    <i className="fab fa-fw fa-google text-google-icon me-2"></i>Sign up with Google
                </a>
                <a href="#" className="btn btn-light mb-0">
                    <i className="fab fa-fw fa-facebook-f text-facebook me-2"></i>Sign up with Facebook
                </a>
            </div>
            <p className="mt-3 text-center text-sm">
                ©2022 <a href="/" target="_blank" rel="noopener noreferrer">OtakuUpdates.</a> All rights reserved
            </p>
        </AuthLayout>
    );
}
