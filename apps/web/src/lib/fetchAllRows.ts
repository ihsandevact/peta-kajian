/**
 * Supabase/PostgREST mengembalikan maksimal 1000 baris per request (max_rows).
 * Query tanpa .range() akan terpotong diam-diam di 1000 baris, jadi gunakan helper ini
 * setiap kali butuh *semua* baris (daftar admin, statistik, hitung kontribusi).
 *
 * `buildPage(from, to)` harus mengembalikan query yang SUDAH diurutkan secara stabil
 * (mis. .order('id')) lalu diberi .range(from, to), supaya halaman tidak tumpang tindih.
 */
export const SUPABASE_PAGE_SIZE = 1000;

type PageResult<T> = { data: T[] | null; error: unknown };

export async function fetchAllRows<T>(
  buildPage: (from: number, to: number) => PromiseLike<PageResult<T>>,
  pageSize = SUPABASE_PAGE_SIZE
): Promise<{ data: T[]; error: unknown }> {
  const rows: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await buildPage(from, from + pageSize - 1);
    if (error) return { data: rows, error };
    const page = data ?? [];
    rows.push(...page);
    if (page.length < pageSize) return { data: rows, error: null };
  }
}
