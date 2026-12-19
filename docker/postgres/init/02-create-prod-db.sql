-- Τρέχει ΜΟΝΟ την πρώτη φορά που δημιουργείται το volume της PostgreSQL.
-- Φτιάχνει τη βάση του τοπικού container παραγωγής (pnpm prod:up). Είναι
-- χωριστή από τη βάση ανάπτυξης, γιατί εκεί το σχήμα το στήνουν ΜΟΝΟ οι
-- migrations, όπως θα γίνεται και στον πραγματικό server.
SELECT 'CREATE DATABASE vardalis_gaz_prod OWNER vardalis'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'vardalis_gaz_prod')\gexec
