alter table public.registrations_2027 add column if not exists university_email text;

do $$
begin
  if exists (
    select 1 from pg_attribute a
    where a.attrelid = 'public.registrations_2027'::regclass
      and a.attname = 'university_email'
      and not a.attisdropped
      and format_type(a.atttypid, a.atttypmod) is distinct from 'text'
  ) then
    raise exception 'public.registrations_2027.university_email has an incompatible column type (expected text). Migrate this column manually, then re-run this migration.';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_university_email_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_university_email_check
      check (
        university_email is not null
        and university_email = lower(university_email)
        and char_length(university_email) between 3 and 320
        and university_email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]{2,}$'
        and university_email ~ '[.]edu$'
      ) not valid;
  end if;
end $$;
