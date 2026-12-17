-- Run after importing the existing KassenSpiel data into the prepared Neon database.
CREATE TABLE IF NOT EXISTS public.ks_neon_login_limits (
 key text PRIMARY KEY, attempts integer NOT NULL, window_start timestamptz NOT NULL
);
ALTER TABLE public.ks_neon_login_limits ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.ks_seed_new_company_user_state() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
DECLARE shared_state jsonb; shared_updated_at bigint;
BEGIN
 IF new.company_id IS NULL THEN RETURN new; END IF;
 SELECT state, updated_at INTO shared_state, shared_updated_at FROM public.ks_v16_account_state WHERE company_id=new.company_id ORDER BY updated_at DESC LIMIT 1;
 IF shared_state IS NOT NULL THEN INSERT INTO public.ks_v16_account_state(user_id,company_id,state,updated_at) VALUES(new.id,new.company_id,shared_state,coalesce(shared_updated_at,0)) ON CONFLICT(user_id) DO NOTHING; END IF;
 RETURN new;
END; $$;
CREATE OR REPLACE FUNCTION public.ks_sync_company_account_state() RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $$
BEGIN
 IF new.company_id IS NULL OR pg_trigger_depth()>1 THEN RETURN new; END IF;
 UPDATE public.ks_v16_account_state SET state=new.state,updated_at=new.updated_at WHERE company_id=new.company_id AND user_id<>new.user_id;
 INSERT INTO public.ks_v16_account_state(user_id,company_id,state,updated_at) SELECT u.id,new.company_id,new.state,new.updated_at FROM public.ks_v16_users u WHERE u.company_id=new.company_id ON CONFLICT(user_id) DO NOTHING;
 RETURN new;
END; $$;
CREATE TRIGGER ks_neon_seed_state AFTER INSERT ON public.ks_v16_users FOR EACH ROW EXECUTE FUNCTION public.ks_seed_new_company_user_state();
CREATE TRIGGER ks_neon_sync_state AFTER INSERT OR UPDATE ON public.ks_v16_account_state FOR EACH ROW EXECUTE FUNCTION public.ks_sync_company_account_state();
