create extension if not exists pg_net;
create or replace function public.enem_med_first_access() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status is distinct from 'paid' or new.amount_cents<>499 then return new; end if;
 if tg_op='UPDATE' and old.status='paid' then return new; end if;
 begin
 perform net.http_post(url:='https://hqfsgknxyfocifhpcjon.supabase.co/auth/v1/otp',
 headers:=jsonb_build_object('apikey','eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhxZnNna254eWZvY2lmaHBjam9uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgzMTM3NzUsImV4cCI6MjExMzg4OTc3NX0.-8ouDUMUA8vBaQiWR5zGqRYA31-9nE4MlCa4LbwvANc','Content-Type','application/json'),
 body:=jsonb_build_object('email',lower(trim(new.email)),'create_user',true),timeout_milliseconds:=10000);
 exception when others then raise warning 'ENEM MED: falha ao agendar primeiro acesso'; end;
 return new;
end;$$;
revoke all on function public.enem_med_first_access() from public,anon,authenticated;
create trigger enem_med_first_access after insert or update of status on public.enem_med_orders for each row execute function public.enem_med_first_access();