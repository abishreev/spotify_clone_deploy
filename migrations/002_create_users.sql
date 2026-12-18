CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(24) PRIMARY KEY CHECK (id ~ '^[0-9a-f]{24}$'),
    display_name VARCHAR(80) NOT NULL CHECK (length(btrim(display_name)) > 0),
    email VARCHAR(254) NOT NULL UNIQUE CHECK (email = lower(email)),
    password_hash TEXT NOT NULL,
    role VARCHAR(10) NOT NULL DEFAULT 'user'
        CHECK (role IN ('user', 'admin')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
