-- Modul: cron
-- pg_cron berjalan di dalam Postgres, jadi tetap jalan walau Next.js mati

create extension if not exists pg_cron with schema pg_catalog;

grant usage on schema cron to postgres;

-- Setiap menit
select cron.schedule(
  'cron_cancel_empty_schedules',
  '* * * * *',
  'select private.cron_cancel_empty_schedules()'
);

-- Setiap hari 23.59 WIB (16.59 UTC)
select cron.schedule(
  'cron_finish_unfinished_schedules',
  '59 16 * * *',
  'select private.cron_finish_unfinished_schedules()'
);
