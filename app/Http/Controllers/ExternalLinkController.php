<?php

// app/Http/Controllers/ExternalLinkController.php

namespace App\Http\Controllers;

use App\Models\Release;

class ExternalLinkController extends Controller
{
    public function redirect($id)
    {
        $release = Release::findOrFail($id);
        // TODO: increment click metrics here if you like
        return redirect()->away($release->url);
    }
}
