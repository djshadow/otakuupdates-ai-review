<?php

namespace App\Policies;

use App\Models\Review;
use App\Models\User;

class ReviewPolicy
{
    // app/Policies/ReviewPolicy.php
    protected function isAdmin(User $user): bool {
        if (method_exists($user, 'hasRole')) {
            return $user->hasRole('admin') || $user->hasRole('moderator');
        }
        return (bool) (($user->is_admin ?? false) || ($user->is_mod ?? false));
    }

    public function update(User $user, Review $review): bool {
        return $review->user_id === $user->id || $this->isAdmin($user);
    }

    public function delete(User $user, Review $review): bool {
        return $review->user_id === $user->id || $this->isAdmin($user);
    }

}
