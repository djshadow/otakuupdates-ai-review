<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProfileRequest extends FormRequest
{
    // Determine if the user is authorized to make this request.
    // Usually we return true if the user is logged in, or we do more logic.
    public function authorize(): bool
    {
        return true;
    }

    // The validation rules for updating profile fields
    public function rules(): array
    {
        return [
            'name'       => 'required|string|max:255',
            'avatar'     => 'nullable|image|max:2048', // e.g. 2 MB max
            'date_format'=> 'nullable|string|max:255',
            'timezone'   => 'nullable|string|max:255',
            // Add more fields as needed
        ];
    }

    // (Optional) Custom messages
    public function messages()
    {
        return [
            'name.required' => 'Please enter your username.',
            'avatar.image'  => 'Avatar must be an image file.',
            // etc.
        ];
    }
}
