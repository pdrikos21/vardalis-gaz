-- Τρέχει ΜΟΝΟ την πρώτη φορά που δημιουργείται το volume της PostgreSQL.
-- Φτιάχνει τη χωριστή βάση δοκιμών, ώστε τα tests να μην αγγίζουν ποτέ
-- τα δεδομένα της βάσης ανάπτυξης.
CREATE DATABASE vardalis_gaz_test OWNER vardalis;
