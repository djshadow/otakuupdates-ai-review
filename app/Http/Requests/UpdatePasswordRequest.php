<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdatePasswordRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            // If you want them to confirm old password:
            'current_password'         => 'required',
            
            // 'new_password' + 'new_password_confirmation' => 'required|confirmed|min:8'
            // but we are naming it "new_password" in the form code
            'new_password'             => 'required|confirmed|min:8',
            'new_password_confirmation'=> 'required',
        ];
    }

    public function messages()
    {
        return [
            'current_password.required'          => 'Please enter your current password.',
            'new_password.required'              => 'Please enter a new password.',
            'new_password.confirmed'             => 'The new password fields do not match.',
            'new_password.min'                   => 'Your new password must be at least 8 characters long.',
            'new_password_confirmation.required' => 'Please confirm your new password.',
        ];
    }
}
