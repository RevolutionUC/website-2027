insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'revuc-2027-resumes',
  'revuc-2027-resumes',
  false,
  5242880,
  array['application/pdf']::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

do $$
declare
  pol record;
begin
  for pol in
    select policyname
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and (
        coalesce(qual, '') ilike '%revuc-2027-resumes%'
        or coalesce(with_check, '') ilike '%revuc-2027-resumes%'
      )
  loop
    execute format('drop policy if exists %I on storage.objects', pol.policyname);
  end loop;

  for pol in
    select policyname
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'buckets'
      and (
        coalesce(qual, '') ilike '%revuc-2027-resumes%'
        or coalesce(with_check, '') ilike '%revuc-2027-resumes%'
      )
  loop
    execute format('drop policy if exists %I on storage.buckets', pol.policyname);
  end loop;
end $$;

do $$
declare
  unsafe text;
begin
  select string_agg(format('%s (%s on %s)', policyname, cmd, array_to_string(roles, ',')), '; ')
  into unsafe
  from pg_policies
  where schemaname = 'storage'
    and tablename = 'objects'
    and permissive = 'PERMISSIVE'
    and roles && array['public', 'anon', 'authenticated']::name[]
    and not (
      (qual is not null or with_check is not null)
      and (
        qual is null
        or (qual ~* 'bucket_id\s*=\s*''[^'']+''' and qual !~* '(<>|!=|\mor\M|\mnot\M)')
      )
      and (
        with_check is null
        or (with_check ~* 'bucket_id\s*=\s*''[^'']+''' and with_check !~* '(<>|!=|\mor\M|\mnot\M)')
      )
    );

  if unsafe is not null then
    raise exception 'Unsafe storage.objects policies would expose revuc-2027-resumes to public/anon/authenticated roles: %. Scope them to a single bucket (bucket_id = ''...'') or drop them, then re-run this migration.', unsafe;
  end if;
end $$;
