BEGIN;

ALTER TABLE songs
    ALTER COLUMN album DROP NOT NULL,
    ALTER COLUMN album SET DEFAULT 'Not mentioned',
    ALTER COLUMN duration DROP NOT NULL,
    ALTER COLUMN duration SET DEFAULT NULL,
    ALTER COLUMN genre DROP NOT NULL,
    ALTER COLUMN genre SET DEFAULT 'Not mentioned';

COMMIT;

--- this will helps to set the default values in the database that already exists
