create table if not exists public.registrations_2027 (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  first_name text not null,
  last_name text not null,
  age integer not null,
  gender text not null,
  ethnicity text not null,
  phone text not null,
  email text not null,
  school text not null,
  level_of_study text not null,
  other_level_of_study text,
  major text not null,
  other_major text,
  country text not null,
  graduation_year text not null,
  tshirt_size text not null,
  food_preferences text[] not null,
  food_allergy text,
  resume_url text not null,
  num_hacks text not null,
  linkedin text not null,
  github text not null,
  add_notes text,
  mlh_coc boolean not null,
  mlh_sharing boolean not null,
  mlh_emails boolean not null
);

alter table public.registrations_2027 add column if not exists id uuid default gen_random_uuid();
alter table public.registrations_2027 add column if not exists created_at timestamptz default now();
alter table public.registrations_2027 add column if not exists first_name text;
alter table public.registrations_2027 add column if not exists last_name text;
alter table public.registrations_2027 add column if not exists age integer;
alter table public.registrations_2027 add column if not exists gender text;
alter table public.registrations_2027 add column if not exists ethnicity text;
alter table public.registrations_2027 add column if not exists phone text;
alter table public.registrations_2027 add column if not exists email text;
alter table public.registrations_2027 add column if not exists school text;
alter table public.registrations_2027 add column if not exists level_of_study text;
alter table public.registrations_2027 add column if not exists other_level_of_study text;
alter table public.registrations_2027 add column if not exists major text;
alter table public.registrations_2027 add column if not exists other_major text;
alter table public.registrations_2027 add column if not exists country text;
alter table public.registrations_2027 add column if not exists graduation_year text;
alter table public.registrations_2027 add column if not exists tshirt_size text;
alter table public.registrations_2027 add column if not exists food_preferences text[];
alter table public.registrations_2027 add column if not exists food_allergy text;
alter table public.registrations_2027 add column if not exists resume_url text;
alter table public.registrations_2027 add column if not exists num_hacks text;
alter table public.registrations_2027 add column if not exists linkedin text;
alter table public.registrations_2027 add column if not exists github text;
alter table public.registrations_2027 add column if not exists add_notes text;
alter table public.registrations_2027 add column if not exists mlh_coc boolean;
alter table public.registrations_2027 add column if not exists mlh_sharing boolean;
alter table public.registrations_2027 add column if not exists mlh_emails boolean;

do $$
declare
  mismatched text;
begin
  select string_agg(format('%s (expected %s, found %s)', e.column_name, e.expected_type, coalesce(format_type(a.atttypid, a.atttypmod), 'missing')), '; ')
  into mismatched
  from (values
      ('id', 'uuid'),
      ('created_at', 'timestamp with time zone'),
      ('first_name', 'text'),
      ('last_name', 'text'),
      ('age', 'integer'),
      ('gender', 'text'),
      ('ethnicity', 'text'),
      ('phone', 'text'),
      ('email', 'text'),
      ('school', 'text'),
      ('level_of_study', 'text'),
      ('other_level_of_study', 'text'),
      ('major', 'text'),
      ('other_major', 'text'),
      ('country', 'text'),
      ('graduation_year', 'text'),
      ('tshirt_size', 'text'),
      ('food_preferences', 'text[]'),
      ('food_allergy', 'text'),
      ('resume_url', 'text'),
      ('num_hacks', 'text'),
      ('linkedin', 'text'),
      ('github', 'text'),
      ('add_notes', 'text'),
      ('mlh_coc', 'boolean'),
      ('mlh_sharing', 'boolean'),
      ('mlh_emails', 'boolean')
    ) as e(column_name, expected_type)
  left join pg_attribute a
    on a.attrelid = 'public.registrations_2027'::regclass
   and a.attname = e.column_name
   and not a.attisdropped
  where format_type(a.atttypid, a.atttypmod) is distinct from e.expected_type;

  if mismatched is not null then
    raise exception 'public.registrations_2027 has incompatible column types: %. Migrate these columns manually, then re-run this migration.', mismatched;
  end if;
end $$;

alter table public.registrations_2027 alter column id set default gen_random_uuid();
alter table public.registrations_2027 alter column created_at set default now();
alter table public.registrations_2027 alter column id set not null;
alter table public.registrations_2027 alter column created_at set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.registrations_2027'::regclass and contype = 'p'
  ) then
    alter table public.registrations_2027 add primary key (id);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_required_fields_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_required_fields_check
      check (
        first_name is not null
        and last_name is not null
        and age is not null
        and gender is not null
        and ethnicity is not null
        and phone is not null
        and email is not null
        and school is not null
        and level_of_study is not null
        and major is not null
        and country is not null
        and graduation_year is not null
        and tshirt_size is not null
        and food_preferences is not null
        and resume_url is not null
        and num_hacks is not null
        and linkedin is not null
        and github is not null
        and mlh_coc is not null
        and mlh_sharing is not null
        and mlh_emails is not null
      ) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_age_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_age_check
      check (age between 18 and 100) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_text_lengths_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_text_lengths_check
      check (
        char_length(first_name) between 1 and 100
        and char_length(last_name) between 1 and 100
        and char_length(gender) between 1 and 100
        and char_length(ethnicity) between 1 and 100
        and char_length(phone) between 1 and 20
        and char_length(email) between 3 and 320
        and char_length(school) between 1 and 200
        and char_length(level_of_study) between 1 and 200
        and coalesce(char_length(other_level_of_study), 0) <= 200
        and char_length(major) between 1 and 200
        and coalesce(char_length(other_major), 0) <= 200
        and char_length(country) between 1 and 100
        and char_length(graduation_year) between 1 and 30
        and char_length(tshirt_size) between 1 and 10
        and coalesce(char_length(food_allergy), 0) <= 1000
        and char_length(resume_url) between 1 and 2048
        and char_length(num_hacks) between 1 and 10
        and char_length(linkedin) between 1 and 2048
        and char_length(github) between 1 and 2048
        and coalesce(char_length(add_notes), 0) <= 2000
      ) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_email_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_email_check
      check (
        email = lower(email)
        and email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]{2,}$'
      ) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_phone_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_phone_check
      check (phone ~ '^[0-9]{3}-[0-9]{3}-[0-9]{4}$') not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_gender_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_gender_check
      check (gender in ('Woman', 'Man', 'Non-binary', 'Self-describe', 'Prefer not to say')) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_ethnicity_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_ethnicity_check
      check (ethnicity in (
        'American Indian or Alaska Native',
        'Asian',
        'Black or African American',
        'Hispanic or Latino/a/x',
        'Middle Eastern or North African',
        'Native Hawaiian or Other Pacific Islander',
        'White',
        'Multiracial',
        'Self-describe',
        'Prefer not to say'
      )) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_level_of_study_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_level_of_study_check
      check (level_of_study in (
        'Less than Secondary / High School',
        'Secondary / High School',
        'Undergraduate University (2 year - community college or similar)',
        'Undergraduate University (3+ year)',
        'Graduate University (Masters, Professional, Doctoral, etc)',
        'Code School / Bootcamp',
        'Other Vocational / Trade Program or Apprenticeship',
        'Post Doctorate',
        'Other',
        'I''m not currently a student',
        'Prefer not to answer'
      )) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_graduation_year_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_graduation_year_check
      check (graduation_year in ('Already graduated', '2026', '2027', '2028', '2029', '2030', '2031', '2032')) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_tshirt_size_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_tshirt_size_check
      check (tshirt_size in ('XS', 'S', 'M', 'L', 'XL', '2XL', '3XL')) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_num_hacks_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_num_hacks_check
      check (num_hacks in ('0', '1-5', '5-10', '10+')) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_food_preferences_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_food_preferences_check
      check (
        coalesce(array_length(food_preferences, 1), 0) > 0
        and food_preferences <@ array[
          'No restrictions',
          'Vegetarian',
          'Vegan',
          'Pescatarian',
          'Gluten-free / Celiac',
          'Dairy-free',
          'Halal',
          'Kosher',
          'Other'
        ]::text[]
        and not (
          food_preferences @> array['No restrictions']::text[]
          and coalesce(array_length(food_preferences, 1), 0) > 1
        )
      ) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_other_fields_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_other_fields_check
      check (
        (level_of_study <> 'Other' or nullif(btrim(other_level_of_study), '') is not null)
        and (major <> 'Other' or nullif(btrim(other_major), '') is not null)
      ) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_profile_urls_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_profile_urls_check
      check (
        linkedin ~ '^https://www[.]linkedin[.]com/in/([A-Za-z0-9_-]|%[0-9A-Fa-f]{2}){3,100}/$'
        and github ~ '^https://github[.]com/[A-Za-z0-9]([A-Za-z0-9-]{0,37}[A-Za-z0-9])?$'
      ) not valid;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'registrations_2027_mlh_consent_check'
      and conrelid = 'public.registrations_2027'::regclass
  ) then
    alter table public.registrations_2027
      add constraint registrations_2027_mlh_consent_check
      check (mlh_coc = true and mlh_sharing = true) not valid;
  end if;
end $$;

-- Fails if existing rows contain case-insensitive duplicate emails; dedupe first.
create unique index if not exists registrations_2027_lower_email_unique_idx
  on public.registrations_2027 (lower(email));

alter table public.registrations_2027 enable row level security;
revoke all on table public.registrations_2027 from public, anon, authenticated;
grant select, insert, update, delete on table public.registrations_2027 to service_role;
