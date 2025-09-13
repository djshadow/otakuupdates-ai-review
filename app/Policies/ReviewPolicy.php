<?php

namespace App\Policies;

use App\Models\Review;
use App\Models\User;

class ReviewPolicy
{
    protected function isAdmin(User $user): bool
    {
        // Works whether you use spatie/permission or a boolean flag.
        if (method_exists($user, 'hasRole')) {
            return $user->hasRole('admin');
        }
        return (bool)($user->is_admin ?? false);
    }

    public function update(User $user, Review $review): bool
    {
        return $review->user_id === $user->id || $this->isAdmin($user);
    }

    public function delete(User $user, Review $review): bool
    {
        return $review->user_id === $user->id || $this->isAdmin($user);
    }
}
