-- Protect privileged columns of public.user_roles.
--
-- 1) Privilege escalation: the policies "Users can request contributor role"
--    (UPDATE) and "Users can insert their own role row" (INSERT) only check
--    auth.uid() = user_id, so any signed-in user could set their own
--    role = 'admin' / is_trusted = true and gain admin rights through
--    public.is_admin_user(). A trigger now blocks non-admins from changing the
--    privileged columns, while still letting them submit a contributor request.
--
-- Independent of the web app code, so it can be applied right away. Reads are
-- restricted separately in 20261128120100_restrict_user_roles_reads.sql.
--
-- Additive and backward compatible for the app's own flows: sign-up inserts
-- role = 'user', contributor requests only set request_* fields and resend the
-- unchanged role, and admin actions run as an admin or as service_role.

CREATE OR REPLACE FUNCTION public.protect_user_roles_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
-- SECURITY INVOKER on purpose: current_user must be the caller's role
-- (service_role, postgres, authenticated, ...), not the function owner.
SET search_path = ''
AS $$
BEGIN
  -- Trusted server-side roles and admins may change anything.
  IF current_user IN ('postgres', 'service_role', 'supabase_admin')
     OR public.is_admin_user(auth.uid()) THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    -- An upsert on an existing row fires this INSERT trigger first; the
    -- UPDATE branch below validates the actual change, so skip here.
    IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = NEW.user_id) THEN
      RETURN NEW;
    END IF;

    IF NEW.role IS DISTINCT FROM 'user'
       OR NEW.is_trusted IS DISTINCT FROM false
       OR NEW.reviewed_at IS NOT NULL
       OR NEW.reviewed_by IS NOT NULL
       OR NEW.request_status NOT IN ('none', 'pending') THEN
      RAISE EXCEPTION 'Only admins can set role, is_trusted, review fields or an approved/rejected status'
        USING ERRCODE = '42501';
    END IF;
    RETURN NEW;
  END IF;

  -- UPDATE
  IF NEW.role IS DISTINCT FROM OLD.role
     OR NEW.is_trusted IS DISTINCT FROM OLD.is_trusted
     OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
     OR NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR (NEW.request_status IS DISTINCT FROM OLD.request_status
         AND NEW.request_status NOT IN ('none', 'pending')) THEN
    RAISE EXCEPTION 'Only admins can change role, is_trusted, review fields or approve/reject a request'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

ALTER FUNCTION public.protect_user_roles_privileged_columns() OWNER TO postgres;

DROP TRIGGER IF EXISTS protect_user_roles_privileged_columns ON public.user_roles;
CREATE TRIGGER protect_user_roles_privileged_columns
  BEFORE INSERT OR UPDATE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_user_roles_privileged_columns();

