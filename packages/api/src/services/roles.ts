import type { TypedSupabaseClient } from '@peta-kajian/db';

export type AppUserRole = 'admin' | 'kontributor' | 'user';
export type ContributorRequestStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface UserRole {
  role: AppUserRole;
  isTrusted: boolean;
  requestStatus: ContributorRequestStatus;
}

/**
 * The user's effective role, with the same rules as the web app
 * (apps/web/src/lib/services/admin.ts):
 * 1. admin when public.is_admin_user() says so (role row or admin email);
 * 2. otherwise the role stored in user_roles;
 * 3. a 'user' who has created sessions counts as a legacy kontributor.
 * `db` must act as the user, so RLS limits user_roles to their own row.
 */
export async function resolveUserRole(db: TypedSupabaseClient, userId: string): Promise<UserRole> {
  const [adminResult, rowResult] = await Promise.all([
    db.rpc('is_admin_user', { target_uid: userId }),
    db.from('user_roles').select('role, is_trusted, request_status').eq('user_id', userId).maybeSingle(),
  ]);
  if (adminResult.error) throw adminResult.error;
  if (rowResult.error) throw rowResult.error;

  const row = rowResult.data;
  const requestStatus = (row?.request_status as ContributorRequestStatus | undefined) ?? 'none';

  if (adminResult.data === true) {
    return { role: 'admin', isTrusted: true, requestStatus };
  }

  const storedRole = (row?.role as AppUserRole | undefined) ?? 'user';
  if (storedRole !== 'user') {
    return { role: storedRole, isTrusted: Boolean(row?.is_trusted), requestStatus };
  }

  const { count, error } = await db
    .from('study_sessions')
    .select('id', { count: 'exact', head: true })
    .eq('created_by', userId);
  if (error) throw error;
  if (count && count > 0) {
    return { role: 'kontributor', isTrusted: Boolean(row?.is_trusted), requestStatus: 'approved' };
  }

  return { role: 'user', isTrusted: Boolean(row?.is_trusted), requestStatus };
}
