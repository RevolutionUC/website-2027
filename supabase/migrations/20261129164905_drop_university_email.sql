-- University email is no longer collected. Dropping the column also drops
-- registrations_2027_university_email_check.
alter table public.registrations_2027 drop column if exists university_email;
