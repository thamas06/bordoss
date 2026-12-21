<?php

// Sites autorisés à appeler l'API. L'authentification se fait par jeton (en-tête Authorization), sans cookie.
$origins = array_filter(array_map('trim', explode(',', (string) env('CORS_ALLOWED_ORIGINS', ''))));

return [
    'paths' => ['api/*'],
    'allowed_methods' => ['*'],
    'allowed_origins' => array_values(array_unique(array_merge([
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'https://thamas06.github.io',
        'https://brrcinquantenaires-b-1.onrender.com',
        'https://brrcinquantenaires-b-87z2.onrender.com',
    ], $origins))),
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => false,
];
