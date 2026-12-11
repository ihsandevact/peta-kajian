import { supabase } from '../supabase';
import { fetchAllRows } from '@/lib/fetchAllRows';
import { hasPhysicalLocation, type StudySession } from '@peta-kajian/domain/session';

export { hasPhysicalLocation, type StudySession, type Venue } from '@peta-kajian/domain/session';

export interface FetchSessionsOptions {
  requireLocation?: boolean; // Default true: hanya sesi dengan titik fisik di peta (offline / hybrid)
  includeTestSessions?: boolean; // Default false: jika true, sertakan kajian bertanda is_test = true (khusus admin)
}

// Untuk sementara kita menggunakan query biasa
// Nanti bisa diganti dengan rpc calls untuk query ST_DWithin (radius)
export async function fetchActiveSessions(
  options: FetchSessionsOptions = { requireLocation: true, includeTestSessions: false }
): Promise<StudySession[]> {
  const requireLocation = options.requireLocation ?? true;
  const includeTestSessions = options.includeTestSessions ?? false;

  // Kajian tematik dianggap selesai 2 jam setelah mulai (sama dengan isPast di domain/recurring).
  // Jangan ambil yang sudah lewat: PostgREST membatasi 1000 baris per query, dan kajian lama
  // (urutan start_datetime naik) akan memenuhi kuota sehingga kajian baru terpotong.
  const pastCutoff = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

  const buildQuery = (withTestFilter: boolean) => {
    let q = supabase
      .from('study_sessions')
      .select(`
        *,
        venues${requireLocation ? '!inner' : ''} (*)
      `)
      .eq('status', 'confirmed')
      .or(`is_recurring.eq.true,start_datetime.is.null,start_datetime.gte.${pastCutoff}`)
      .order('start_datetime', { ascending: true });

    if (withTestFilter) {
      // Pengguna umum hanya melihat kajian non-test (is_test is null atau is_test = false)
      q = q.or('is_test.is.null,is_test.eq.false');
    }

    if (requireLocation) {
      q = q.not('venue_id', 'is', null);
    }

    return q;
  };

  let { data, error } = await buildQuery(!includeTestSessions);

  // Fallback: Jika kolom is_test belum dibuat di database Supabase (Postgres error 42703 / column does not exist),
  // jalankan ulang query tanpa filter is_test agar aplikasi tetap berfungsi normal.
  if (error && !includeTestSessions && (error.code === '42703' || error.message?.includes('is_test'))) {
    console.warn('[fetchActiveSessions] Kolom is_test belum tersedia di Supabase, fallback query tanpa filter is_test:', error.message);
    const fallbackRes = await buildQuery(false);
    data = fallbackRes.data;
    error = fallbackRes.error;
  }

  if (error) {
    console.error('Error fetching sessions:', error.message || error.details || error);
    throw error;
  }

  const sessions = (data as StudySession[]) || [];

  if (requireLocation) {
    return sessions.filter(hasPhysicalLocation);
  }

  return sessions;
}

export async function fetchSessionById(id: string): Promise<StudySession | null> {
  try {
    const { data, error } = await supabase
      .from('study_sessions')
      .select(`
        *,
        venues (*)
      `)
      .eq('id', id)
      .maybeSingle();

    if (error || !data) {
      return null;
    }
    return data as StudySession;
  } catch (err) {
    console.error('Error fetching session by id:', err);
    return null;
  }
}

export interface ContributorEntry {
  name: string;
  count: number;
  badge?: string;
  handle?: string;
}

export interface LeaderboardGroup {
  volunteers: ContributorEntry[];
  channels: ContributorEntry[];
}

export async function fetchContributorLeaderboard(): Promise<LeaderboardGroup> {
  try {
    const { data } = await fetchAllRows<{ contributor_name: string | null }>((from, to) =>
      supabase
        .from('study_sessions')
        .select('contributor_name')
        .not('contributor_name', 'is', null)
        .order('id', { ascending: true })
        .range(from, to)
    );

    const volunteerCounts: Record<string, number> = {};
    const channelCounts: Record<string, number> = {};

    if (data && data.length > 0) {
      for (const row of data) {
        if (!row.contributor_name) continue;
        if (row.contributor_name.startsWith('@')) {
          channelCounts[row.contributor_name] = (channelCounts[row.contributor_name] || 0) + 1;
        } else {
          volunteerCounts[row.contributor_name] = (volunteerCounts[row.contributor_name] || 0) + 1;
        }
      }
    }

    const volunteers: ContributorEntry[] = Object.entries(volunteerCounts)
      .map(([name, count]) => ({
        name,
        count,
        badge: count >= 10 ? 'Relawan Utama' : count >= 5 ? 'Kontributor Aktif' : 'Relawan Baru'
      }))
      .sort((a, b) => b.count - a.count);

    // Kanal sumber informasi publik dari bot scraper
    const seedChannels: ContributorEntry[] = [
      { name: 'KHB Official', handle: '@khalidbasalamahofficial', count: 32, badge: 'Media Partner' },
      { name: 'Info Kajian Jabodetabek', handle: '@kajianjabodetabek', count: 28, badge: 'Kanal Telegram' },
      { name: 'Rumaysho Info', handle: '@rumayshocom', count: 21, badge: 'Media Partner' },
      { name: 'Grup Islam Sunnah', handle: '@grupislamsunnah', count: 17, badge: 'Kanal Telegram' },
      { name: 'Info Kajian Indonesia', handle: '@infokajian_id', count: 14, badge: 'Kanal Telegram' },
      { name: 'DzulqarnainMS Official', handle: '@dzulqarnainms', count: 11, badge: 'Media Partner' },
      { name: 'Adi Hidayat Official', handle: '@adihidayatofficial', count: 9, badge: 'Media Partner' },
    ];

    const channelEntries: ContributorEntry[] = Object.entries(channelCounts).map(([handle, count]) => ({
      name: handle.replace(/^@/, '').replace(/_/g, ' '),
      handle: handle,
      count,
      badge: 'Kanal Aktif'
    }));

    const combinedChannels = [...channelEntries];
    for (const seed of seedChannels) {
      if (!combinedChannels.some(c => c.handle?.toLowerCase() === seed.handle?.toLowerCase())) {
        combinedChannels.push(seed);
      }
    }
    combinedChannels.sort((a, b) => b.count - a.count);

    return {
      volunteers,
      channels: combinedChannels.slice(0, 10),
    };
  } catch (err) {
    console.error('Error fetching leaderboard:', err);
    return {
      volunteers: [],
      channels: [
        { name: 'KHB Official', handle: '@khalidbasalamahofficial', count: 32, badge: 'Media Partner' },
        { name: 'Info Kajian Jabodetabek', handle: '@kajianjabodetabek', count: 28, badge: 'Kanal Telegram' },
        { name: 'Rumaysho Info', handle: '@rumayshocom', count: 21, badge: 'Media Partner' },
        { name: 'Grup Islam Sunnah', handle: '@grupislamsunnah', count: 17, badge: 'Kanal Telegram' },
        { name: 'Info Kajian Indonesia', handle: '@infokajian_id', count: 14, badge: 'Kanal Telegram' },
      ]
    };
  }
}
