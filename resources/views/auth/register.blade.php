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
                            <div class="col-lg-6 d-md-flex align-items-center order-2 order-lg-1">
                                <div class="p-3 p-lg-5">
                                    <img src="{{ asset('assets/images/element/signin.svg') }}" alt="">
                                </div>
                                <div class="vr opacity-1 d-none d-lg-block"></div>
                            </div>
                            <!-- Registration Form -->
                            <div class="col-lg-6 order-1">
                                <div class="p-4 p-sm-6">
                                    <!-- Logo -->
                                    <a href="{{ url('/') }}">
                                        <img class="h-50px mb-4" src="{{ asset('assets/images/logo.png') }}" alt="logo">
                                    </a>
                                    <!-- Title -->
                                    <h1 class="mb-2 h3">Create new account</h1>
                                    <p class="mb-0">Already a member? <a href="{{ route('login') }}">Log in</a></p>

                                    <!-- Custom Registration Form START -->
                                    <div class="mt-4 text-start">
                                        @if($errors->any())
                                            <div class="alert alert-danger">
                                                {{ $errors->first() }}
                                            </div>
                                        @endif

                                        <form method="POST" action="{{ route('register') }}">
                                            @csrf
                                            @if(request()->has('redirect'))
                                                <input type="hidden" name="redirect" value="{{ request()->query('redirect') }}" />
                                            @endif
                                            <!-- Username -->
                                            <div class="mb-3">
                                                <label for="name" class="form-label">Username</label>
                                                <input type="text" name="name" id="name" class="form-control" value="{{ old('name') }}" required />
                                            </div>
                                            <!-- E-mail -->
                                            <div class="mb-3">
                                                <label for="email" class="form-label">E-mail</label>
                                                <input type="email" name="email" id="email" class="form-control" value="{{ old('email') }}" required />
                                            </div>
                                            <!-- Password -->
                                            <div class="mb-3">
                                                <label for="password" class="form-label">Password</label>
                                                <input type="password" name="password" id="password" class="form-control" required />
                                            </div>
                                            <!-- Confirm Password -->
                                            <div class="mb-3">
                                                <label for="password_confirmation" class="form-label">Confirm Password</label>
                                                <input type="password" name="password_confirmation" id="password_confirmation" class="form-control" required />
                                            </div>
                                            <!-- Submit -->
                                            <div>
                                                <button type="submit" class="btn btn-primary w-100 mb-0">Register</button>
                                            </div>
                                        </form>
                                    </div>
                                    <!-- Custom Registration Form END -->

                                    <!-- Divider -->
                                    <div class="position-relative my-4">
                                        <hr>
                                        <p class="small position-absolute top-50 start-50 translate-middle bg-mode px-1 px-sm-2">Or sign up with</p>
                                    </div>

                                    <!-- Social Signup Buttons -->
                                    <div class="vstack gap-3">
                                        <a href="#" class="btn btn-light mb-0"><i class="fab fa-fw fa-google text-google-icon me-2"></i>Sign up with Google</a>
                                        <a href="#" class="btn btn-light mb-0"><i class="fab fa-fw fa-facebook-f text-facebook me-2"></i>Sign up with Facebook</a>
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
