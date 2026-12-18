CREATE TABLE IF NOT EXISTS songs (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL CHECK (length(btrim(title)) > 0),
    artist VARCHAR(150) NOT NULL CHECK (length(btrim(artist)) > 0),
    album VARCHAR(200),
    duration INTEGER CHECK (duration BETWEEN 1 AND 86400),
    genre VARCHAR(100)
);
