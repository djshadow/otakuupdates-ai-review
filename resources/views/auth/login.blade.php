@extends('auth.layout')

@section('content')
<main>
    <section class="vh-xxl-100">
        <div class="container h-100 d-flex px-0 px-sm-4">
            <div class="row justify-content-center align-items-center m-auto">
                <div class="col-12">
                    <div class="bg-mode shadow rounded-3 overflow-hidden">
                        <div class="row g-0">
                            <!-- Vector Image -->
                            <div class="col-lg-6 d-flex align-items-center order-2 order-lg-1">
                                <div class="p-3 p-lg-5">
                                    <img src="{{ asset('assets/images/element/signin.svg') }}" alt="">
                                </div>
                                <div class="vr opacity-1 d-none d-lg-block"></div>
                            </div>
                            <!-- Login Form -->
                            <div class="col-lg-6 order-1">
                                <div class="p-4 p-sm-7">
                                    <!-- Logo -->
                                    <a href="{{ url('/') }}">
                                        <img class="h-50px mb-4" src="{{ asset('assets/images/logo.png') }}" alt="logo">
                                    </a>
                                    <!-- Title -->
                                    <h1 class="mb-2 h3">Welcome back</h1>
                                    <p class="mb-0">New here? <a href="{{ route('register') }}">Create an account</a></p>

                                    <!-- Custom Login Form START -->
                                    <div class="mt-4 text-start">
                                        @if($errors->any())
                                            <div class="alert alert-danger">
                                                {{ $errors->first() }}
                                            </div>
                                        @endif

                                        <form method="POST" action="{{ route('login') }}">
                                            @csrf
                                            @if(request()->has('redirect'))
                                                <input type="hidden" name="redirect" value="{{ request()->query('redirect') }}" />
                                            @endif
                                            <!-- Username / Email -->
                                            <div class="mb-3">
                                                <label for="email" class="form-label">Username or E-mail</label>
                                                <input type="text" name="email" id="email" class="form-control" value="{{ old('email') }}" required autofocus />
                                            </div>
                                            <!-- Password -->
                                            <div class="mb-3 position-relative">
                                                <label for="password" class="form-label">Password</label>
                                                <input type="password" name="password" id="password" class="form-control" required autocomplete="off" />
                                                <span class="position-absolute top-50 end-0 translate-middle-y p-0 mt-3">
                                                    <i class="fas fa-eye-slash cursor-pointer p-2"></i>
                                                </span>
                                            </div>
                                            <!-- Remember me -->
                                            <div class="mb-3 d-sm-flex justify-content-between">
                                                <div>
                                                    <input type="checkbox" name="remember" class="form-check-input" id="remember" />
                                                    <label for="remember" class="form-check-label">Remember Me</label>
                                                </div>
                                                <a href="{{ route('password.request') }}">Forgot password?</a>
                                            </div>
                                            <!-- Submit -->
                                            <div>
                                                <button type="submit" class="btn btn-primary w-100 mb-0">Log In</button>
                                            </div>
                                        </form>
                                    </div>
                                    <!-- Custom Login Form END -->

                                    <!-- Divider -->
                                    <div class="position-relative my-4">
                                        <hr>
                                        <p class="small bg-mode position-absolute top-50 start-50 translate-middle px-2">Or sign in with</p>
                                    </div>

                                    <!-- Google and Facebook buttons -->
                                    <div class="vstack gap-3">
                                        <a href="#" class="btn btn-light mb-0"><i class="fab fa-fw fa-google text-google-icon me-2"></i>Sign in with Google</a>
                                        <a href="#" class="btn btn-light mb-0"><i class="fab fa-fw fa-facebook-f text-facebook me-2"></i>Sign in with Facebook</a>
                                    </div>

                                    <!-- Copyright -->
                                    <p class="mb-0 mt-3 text-center">
                                        ©2022 <a target="_blank" href="https://www.otakuupdates.com/">OtakuUpdates.</a> All rights reserved
                                    </p>
                                </div>
                            </div>
                        </div> <!-- row g-0 -->
                    </div> <!-- bg-mode shadow -->
                </div>
            </div>
        </div>
    </section>
</main>
@endsection
