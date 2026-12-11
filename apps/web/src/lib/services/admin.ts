import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@peta-kajian/db';
import { supabase } from '../supabase';
import { fetchAllRows } from '@/lib/fetchAllRows';
import { createClient as createBrowserSupabase } from '@/utils/supabase/client';
import type { StudySession } from './kajian';

/**
 * user_roles is readable only by the row's owner (and admins), so role lookups
 * must run with the user's session. In the browser that is the cookie-backed
 * client; server callers pass their own session client (utils/supabase/server).
 * The anon `supabase` client has no session and would see no rows.
 */
function roleLookupClient(client?: SupabaseClient<Database>): SupabaseClient<Database> {
  if (client) return client;
  if (typeof window !== 'undefined') return createBrowserSupabase();
  return supabase;
}

export const ADMIN_EMAILS = [
  'dev.ihsan.act@gmail.com',
];

/**
 * Pengecekan apakah user memiliki hak akses admin:
 * 1. Email ada di whitelist ADMIN_EMAILS
 * 2. ATAU role di tabel user_roles bernilai 'admin'
 */
export async function checkIsAdmin(
  user: { id?: string; email?: string } | null,
  client?: SupabaseClient<Database>,
): Promise<boolean> {
  if (!user) return false;

  // 1. Cek whitelist email
  if (user.email && ADMIN_EMAILS.includes(user.email.toLowerCase().trim())) {
    return true;
  }

  // 2. Cek database user_roles
  if (user.id) {
    try {
      const { data, error } = await roleLookupClient(client)
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!error && data?.role === 'admin') {
        return true;
      }
    } catch {
      // Abaikan jika tabel belum termigrasi
    }
  }

  return false;
}

export type AppUserRole = 'admin' | 'kontributor' | 'user';
export type ContributorRequestStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface UserRoleInfo {
  role: AppUserRole;
  isTrusted: boolean;
  requestStatus: ContributorRequestStatus;
  communityName?: string | null;
  whatsappNumber?: string | null;
  requestNote?: string | null;
  requestedAt?: string | null;
}

/**
 * Mendapatkan role dan status kepercayaan (isTrusted) user
 */
export async function getUserRoleAndStatus(
  user: { id: string; email?: string } | string,
  client?: SupabaseClient<Database>,
): Promise<UserRoleInfo> {
  const db = roleLookupClient(client);
  const userId = typeof user === 'string' ? user : user.id;
  const userEmail = typeof user === 'string' ? undefined : user.email;
  const isAdminByEmail = userEmail ? ADMIN_EMAILS.includes(userEmail.toLowerCase().trim()) : false;

  try {
    const { data } = await db
      .from('user_roles')
      .select('role, is_trusted, request_status, community_name, whatsapp_number, request_note, requested_at')
      .eq('user_id', userId)
      .maybeSingle();

    if (data) {
      let role = isAdminByEmail ? 'admin' : (data.role as AppUserRole) || 'user';
      let isTrusted = isAdminByEmail ? true : !!data.is_trusted;
      let requestStatus = (data.request_status as ContributorRequestStatus) || 'none';

      // Fallback jika di user_roles masih 'user' tapi pernah buat session (legacy contributor)
      if (role === 'user' && !isAdminByEmail) {
        const { count } = await db
          .from('study_sessions')
          .select('id', { count: 'exact', head: true })
          .eq('created_by', userId);
        if (count && count > 0) {
          role = 'kontributor';
          requestStatus = 'approved';
        }
      }

      return {
        role,
        isTrusted,
        requestStatus,
        communityName: data.community_name || null,
        whatsappNumber: data.whatsapp_number || null,
        requestNote: data.request_note || null,
        requestedAt: data.requested_at || null,
      };
    } else if (userId && !isAdminByEmail) {
      // Baris user_roles belum ada, periksa legacy session
      const { count } = await db
        .from('study_sessions')
        .select('id', { count: 'exact', head: true })
        .eq('created_by', userId);
      if (count && count > 0) {
        return {
          role: 'kontributor',
          isTrusted: false,
          requestStatus: 'approved',
        };
      }
    }
  } catch {
    // Fallback jika belum termigrasi
  }

  return {
    role: isAdminByEmail ? 'admin' : 'user',
    isTrusted: isAdminByEmail,
    requestStatus: 'none',
  };
}

export type AdminSessionStatusFilter = 'pending' | 'confirmed' | 'rejected' | 'all';

export const ADMIN_SESSIONS_PAGE_SIZE = 20;

export interface AdminSessionsPage {
  sessions: StudySession[];
  total: number;
}

/**
 * Satu halaman daftar moderasi kajian (terbaru dulu). Filter status & pencarian dijalankan
 * di database, jadi halaman admin tidak perlu memuat seluruh tabel.
 * Pencarian mencocokkan judul, ustadz, relawan, dan nama masjid.
 */
export async function fetchAdminSessionsPage({
  status,
  search = '',
  page = 1,
  pageSize = ADMIN_SESSIONS_PAGE_SIZE,
}: {
  status: AdminSessionStatusFilter;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<AdminSessionsPage> {
  try {
    // Karakter , ( ) memecah sintaks filter or() PostgREST; % dan _ adalah wildcard ilike.
    const term = search.replace(/[,()%_\\*]/g, ' ').trim();

    let venueIds: string[] = [];
    if (term) {
      const { data: venueRows } = await supabase
        .from('venues')
        .select('id')
        .ilike('name', `%${term}%`)
        .limit(200);
      venueIds = (venueRows || []).map((v) => v.id);
    }

    let query = supabase
      .from('study_sessions')
      .select(
        `
        *,
        venues (*)
      `,
        { count: 'exact' }
      );

    if (status !== 'all') {
      query = query.eq('status', status);
    }

    if (term) {
      const pattern = `%${term}%`;
      const conditions = [
        `title.ilike.${pattern}`,
        `speaker_name.ilike.${pattern}`,
        `contributor_name.ilike.${pattern}`,
      ];
      if (venueIds.length > 0) {
        conditions.push(`venue_id.in.(${venueIds.join(',')})`);
      }
      query = query.or(conditions.join(','));
    }

    const from = (Math.max(1, page) - 1) * pageSize;
    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(from, from + pageSize - 1);

    if (error) {
      console.error('Error fetching admin sessions page:', error);
      return { sessions: [], total: 0 };
    }

    return { sessions: (data || []) as StudySession[], total: count ?? 0 };
  } catch (err) {
    console.error('Fetch Admin Sessions Page Exception:', err);
    return { sessions: [], total: 0 };
  }
}

/**
 * Statistik ringkas untuk dashboard moderasi
 */
export async function fetchAdminStats(): Promise<{
  pending: number;
  confirmed: number;
  rejected: number;
  total: number;
  totalAttendees: number;
}> {
  try {
    const { data, error } = await fetchAllRows<{ status: string | null; attendees_count: number | null }>(
      (from, to) =>
        supabase
          .from('study_sessions')
          .select('status, attendees_count')
          .order('id', { ascending: true })
          .range(from, to)
    );

    if (error || data.length === 0) {
      return { pending: 0, confirmed: 0, rejected: 0, total: 0, totalAttendees: 0 };
    }

    let pending = 0;
    let confirmed = 0;
    let rejected = 0;
    let totalAttendees = 0;

    data.forEach((row) => {
      if (row.status === 'pending') pending++;
      else if (row.status === 'confirmed') confirmed++;
      else if (row.status === 'rejected') rejected++;
      totalAttendees += (row.attendees_count || 0);
    });

    return {
      pending,
      confirmed,
      rejected,
      total: data.length,
      totalAttendees,
    };
  } catch {
    return { pending: 0, confirmed: 0, rejected: 0, total: 0, totalAttendees: 0 };
  }
}
