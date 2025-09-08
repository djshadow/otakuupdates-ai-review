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
                                    <img src="{{ asset('assets/images/element/forgot-pass.svg') }}" alt="">
                                </div>
                                <div class="vr opacity-1 d-none d-lg-block"></div>
                            </div>
                            <!-- Lost Password Form -->
                            <div class="col-lg-6 order-1">
                                <div class="p-4 p-sm-7">
                                    <!-- Logo -->
                                    <a href="{{ url('/') }}">
                                        <img class="mb-4 h-50px" src="{{ asset('assets/images/logo.png') }}" alt="logo">
                                    </a>
                                    <h1 class="mb-2 h3">Forgot password?</h1>
                                    <p class="mb-sm-0">Enter the email address associated with your account.</p>

                                    <div class="mt-sm-4 text-start">
                                        @if (session('status'))
                                            <div class="alert alert-success">{{ session('status') }}</div>
                                        @endif
                                        @if ($errors->any())
                                            <div class="alert alert-danger">{{ $errors->first() }}</div>
                                        @endif

                                        <form method="POST" action="{{ route('password.email') }}">
                                            @csrf
                                            <div class="mb-3">
                                                <label class="form-label" for="email">Email</label>
                                                <input type="email" class="form-control" id="email" name="email" value="{{ old('email') }}" required />
                                            </div>
                                            <div class="d-grid">
                                                <button type="submit" class="btn btn-primary">Get New Password</button>
                                            </div>
                                        </form>
                                    </div>
                                </div>
                            </div><!-- col-lg-6 -->
                        </div><!-- row g-0 -->
                    </div><!-- bg-mode shadow -->
                </div><!-- col-12 -->
            </div><!-- row -->
        </div><!-- container -->
    </section>
</main>
@endsection
