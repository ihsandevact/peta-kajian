import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { recordCronLog } from '@/lib/services/cronLogger';

export const dynamic = 'force-dynamic';

// Simpan kajian lampau selama 90 hari (link yang dibagikan, statistik kontributor, riwayat RSVP),
// baru setelah itu dihapus permanen.
const RETENTION_DAYS = 90;
const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;

export async function GET(req: NextRequest) {
  return handleCleanupPastSessions(req);
}

export async function POST(req: NextRequest) {
  return handleCleanupPastSessions(req);
}

/**
 * Menghapus permanen kajian non-rutin yang sudah lewat lebih dari 90 hari (semua status).
 * Kajian rutin tidak pernah dihapus. Bookmark, RSVP, dan pengingat ikut terhapus (FK CASCADE);
 * catatan kajian pengguna tetap ada (session_id di-set NULL).
 */
async function handleCleanupPastSessions(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');
  const queryKey = req.nextUrl.searchParams.get('key');

  if (cronSecret) {
    const isAuthorized = authHeader === `Bearer ${cronSecret}` || queryKey === cronSecret;
    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Invalid CRON_SECRET' },
        { status: 401 }
      );
    }
  }

  const startTime = Date.now();
  const cutoff = new Date(startTime - RETENTION_MS).toISOString();

  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('study_sessions')
      .delete()
      .or('is_recurring.is.null,is_recurring.eq.false')
      .lt('start_datetime', cutoff)
      .select('id');

    if (error) throw error;

    const deletedCount = data?.length ?? 0;
    const summary = { deletedCount, cutoff, retentionDays: RETENTION_DAYS };

    await recordCronLog({
      job_name: 'cleanup-past-sessions',
      status: 'success',
      duration_ms: Date.now() - startTime,
      summary,
    });

    return NextResponse.json({ success: true, ...summary });
  } catch (err) {
    const message =
      err && typeof err === 'object' && 'message' in err ? String(err.message) : String(err);
    console.error('[cleanup-past-sessions] Gagal menghapus kajian lampau:', err);

    await recordCronLog({
      job_name: 'cleanup-past-sessions',
      status: 'error',
      duration_ms: Date.now() - startTime,
      error_message: message,
    });

    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
