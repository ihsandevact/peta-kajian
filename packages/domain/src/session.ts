/** Tipe inti Sesi Kajian & Venue, dipakai bersama web dan mobile. */

export interface Venue {
  id: string;
  name: string;
  address: string;
  location: any; // Format HexWKB dari PostGIS
  lat: number;
  lng: number;
  facilities: {
    akhwat_area?: boolean;
    parking_car?: boolean;
    kids_friendly?: boolean;
  };
}

export interface StudySession {
  id: string;
  venue_id: string | null;
  speaker_name: string;
  title: string;
  book_title?: string;
  audience_type: 'umum' | 'ikhwan' | 'akhwat';
  is_recurring: boolean;
  recurring_pattern?: string;
  recurring_rule?: any;
  start_datetime?: string;
  poster_url?: string;
  status: 'confirmed' | 'pending' | 'rejected' | 'canceled' | 'postponed';
  rejection_reason?: string | null;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  is_online?: boolean;
  stream_url?: string | null;
  created_by?: string | null;
  contributor_name?: string | null;
  attendees_count?: number;
  is_test?: boolean;
  venues?: Venue | null; // Joined data (null untuk kajian online murni)
}

/** Kajian yang punya titik koordinat fisik (offline / hybrid) */
export function hasPhysicalLocation(s: StudySession): boolean {
  return !!(s.venues?.lat && s.venues?.lng);
}
