'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Drawer } from 'vaul';
import type { StudySession } from '@/lib/services/kajian';
import { hasPhysicalLocation } from '@/lib/services/kajian';
import { getEffectiveSessionInfo } from '@peta-kajian/domain/recurring';
import { useBookmarks } from '@/utils/bookmarks';
import { useAttendance } from '@/utils/attendance';
import { isSessionReminded, toggleSessionReminder } from '@/utils/reminders';
import ShareModal, { shareSessionNative } from '@/components/ShareModal';
import NotificationReminderToggle from '@/components/NotificationReminderToggle';
import { useLivePlayer } from '@/context/LivePlayerContext';
import { extractYouTubeVideoId } from '@/utils/youtube';
import { triggerLoginNudge } from '@/components/LoginNudgePrompt';
import { FEATURE_FLAGS } from '@/config/features';

interface KajianPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: StudySession | null;
  onStartRoute?: (session: StudySession) => void;
}

export default function KajianPreviewModal({
  isOpen,
  onClose,
  session,
  onStartRoute,
}: KajianPreviewModalProps) {
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    setMounted(true);
    const mql = window.matchMedia('(min-width: 768px)');
    setIsDesktop(mql.matches);
    const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  const { isBookmarked, toggle: toggleBookmark } = useBookmarks();
  const { isAttending, toggle: toggleAttendance, getExtraCount } = useAttendance();
  const { playStream, openStudyMode } = useLivePlayer();

  // Reset img error saat session berganti
  useEffect(() => {
    setImgError(false);
  }, [session?.id, session?.poster_url]);

  // Kunci scroll body saat modal terbuka di desktop
  useEffect(() => {
    if (isOpen && isDesktop) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen, isDesktop]);

  // Tutup modal dengan tombol Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !session || !mounted) return null;

  const bookmarked = isBookmarked(session.id);
  const attending = isAttending(session.id);
  const totalAttendees = Math.max(
    0,
    (session.attendees_count || 0) + getExtraCount(session.id)
  );

  const handleToggleAttendance = async () => {
    if (!session || isPast) return;
    const willAttend = !attending;
    toggleAttendance(session.id);
    if (willAttend) {
      if (!isSessionReminded(session.id)) {
        toggleSessionReminder(session.id);
      }
      triggerLoginNudge({ type: 'attendance', title: session.title });
    }
  };

  const now = new Date();
  const info = getEffectiveSessionInfo(session, now);
  const dateObj = info.effectiveDate;
  const hasDate = !!dateObj;
  const isPast = info.isPast && !session.is_recurring;

  // Format Tanggal
  const dateStr = dateObj
    ? dateObj.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : session.recurring_pattern || 'Jadwal Rutin';

  // Format Waktu
  const timeStr = dateObj
    ? dateObj.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB'
    : '';

  const ytVideoId = extractYouTubeVideoId(session.stream_url);
  const rawPoster = session.poster_url?.trim();
  const resolvedPosterUrl =
    rawPoster &&
    rawPoster !== '' &&
    rawPoster.toLowerCase() !== 'null' &&
    rawPoster.toLowerCase() !== 'undefined'
      ? rawPoster
      : ytVideoId
      ? `https://i.ytimg.com/vi/${ytVideoId}/hqdefault.jpg`
      : null;

  const hasPoster = Boolean(resolvedPosterUrl && !imgError);

  const hasRoute = hasPhysicalLocation(session);
  const hasLive = Boolean(
    session.stream_url &&
    session.stream_url.trim() !== '' &&
    session.stream_url.toLowerCase() !== 'null'
  );

  // Google Calendar URL Generator
  const gCalUrl = new URL('https://calendar.google.com/calendar/render');
  if (hasDate && dateObj) {
    const endDateObj = new Date(dateObj.getTime() + 2 * 60 * 60 * 1000);
    const formatGoogleDate = (d: Date) => d.toISOString().replace(/-|:|\.\d\d\d/g, '');
    gCalUrl.searchParams.append('action', 'TEMPLATE');
    gCalUrl.searchParams.append('text', session.title);
    gCalUrl.searchParams.append(
      'dates',
      `${formatGoogleDate(dateObj)}/${formatGoogleDate(endDateObj)}`
    );
    gCalUrl.searchParams.append(
      'details',
      `Pemateri: ${session.speaker_name}\nKitab: ${
        session.book_title && session.book_title !== 'null' ? session.book_title : '-'
      }\n\nDitemukan via Peta Kajian Seluruh Indonesia.`
    );
    gCalUrl.searchParams.append(
      'location',
      `${session.venues?.name || ''}, ${session.venues?.address || ''}`
    );
  }

  const handleShare = () => {
    shareSessionNative(session, () => setIsShareModalOpen(true));
  };

  const handleOpenFullImage = () => {
    if (resolvedPosterUrl) {
      window.open(resolvedPosterUrl, '_blank', 'noopener,noreferrer');
    }
  };

  // Badges status kajian
  const renderBadges = () => (
    <div className="flex flex-wrap items-center gap-1.5">
      {isPast ? (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant bg-surface-container-high px-2.5 py-1 rounded-full border border-surface-container-highest">
          <span className="material-symbols-outlined text-[14px] text-outline">history</span>
          <span>Kajian Telah Selesai</span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
          <span>Kajian Aktif</span>
        </span>
      )}

      <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider bg-surface-container px-2.5 py-1 rounded-full border border-surface-container-high">
        {session.audience_type}
      </span>

      {session.is_online && (
        <span
          className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full border ${
            isPast
              ? 'text-on-surface-variant bg-surface-container border-surface-container-high'
              : 'text-red-700 bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800'
          }`}
        >
          <span className="material-symbols-outlined text-[14px]">
            {isPast ? 'videocam_off' : 'videocam'}
          </span>
          <span>{isPast ? 'Siaran Selesai' : 'Live Streaming'}</span>
        </span>
      )}

      {session.is_test && (
        <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
          <span className="material-symbols-outlined text-[14px] text-amber-600">science</span>
          <span>TEST ADMIN</span>
        </span>
      )}
    </div>
  );

  // Rincian informasi kajian & seluruh tombol aksi
  const renderContentDetails = () => (
    <div className="space-y-4">
      {/* Banner Penanda Kajian Testing Khusus Admin */}
      {session.is_test && (
        <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
          <span className="material-symbols-outlined text-[18px] text-amber-600 shrink-0 mt-0.5">
            science
          </span>
          <div className="flex flex-col">
            <span className="font-bold text-amber-900 dark:text-amber-200">
              Mode Pengujian Internal (Khusus Admin)
            </span>
            <span className="text-[11px] text-amber-800/80 dark:text-amber-300/80 mt-0.5">
              Kajian ini dibuat untuk keperluan pengujian fitur peta, rute jalan, dan navigasi. Hanya
              akun Administrator yang dapat melihat kajian ini.
            </span>
          </div>
        </div>
      )}

      {/* Banner Penanda Arsip Kajian */}
      {isPast && (
        <div className="p-3 rounded-2xl bg-surface-container-high/60 border border-surface-container-highest flex items-start gap-2.5 text-xs text-on-surface-variant">
          <span className="material-symbols-outlined text-[18px] text-outline shrink-0 mt-0.5">
            history
          </span>
          <div className="flex flex-col">
            <span className="font-semibold text-on-surface">Kajian Ini Telah Berakhir</span>
            <span className="text-[11px] text-outline mt-0.5">
              Informasi majelis ini tersimpan sebagai arsip. Anda masih dapat melihat petunjuk rute ke
              lokasi masjid di bawah.
            </span>
          </div>
        </div>
      )}

      {/* Judul & Pemateri */}
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-on-surface leading-snug">
          {session.title}
        </h2>
        <div className="flex items-center gap-1.5 text-sm font-semibold text-primary mt-1">
          <span className="material-symbols-outlined text-[18px]">record_voice_over</span>
          <span>{session.speaker_name}</span>
        </div>

        {/* Kitab Bahasan */}
        {session.book_title &&
          session.book_title.trim() !== '' &&
          session.book_title.toLowerCase() !== 'null' && (
            <div className="flex items-center gap-1.5 text-xs text-outline mt-1 font-medium">
              <span className="material-symbols-outlined text-[16px] shrink-0 text-amber-600">
                menu_book
              </span>
              <span>
                Kitab: <strong className="text-on-surface">{session.book_title}</strong>
              </span>
            </div>
          )}
      </div>

      {/* Rincian Waktu & Lokasi Box */}
      <div className="space-y-2.5 p-3.5 sm:p-4 rounded-2xl bg-surface-container-low/70 border border-surface-container-high text-xs">
        {/* Waktu Pelaksanaan */}
        <div className="flex items-start gap-2.5">
          <span className="material-symbols-outlined text-[18px] text-primary mt-0.5 shrink-0">
            {hasDate ? 'calendar_month' : 'event_repeat'}
          </span>
          <div className="flex flex-col">
            <span className="font-bold text-on-surface text-xs sm:text-sm">
              {hasDate ? dateStr : 'Kajian Rutin'}
            </span>
            <span className="text-[11px] text-outline font-medium mt-0.5">
              {hasDate ? timeStr : dateStr}
            </span>
          </div>
        </div>

        {/* Lokasi Masjid */}
        {session.venues && (
          <div className="flex items-start gap-2.5 pt-2 border-t border-surface-container-high/60">
            <span className="material-symbols-outlined text-[18px] text-emerald-600 mt-0.5 shrink-0">
              location_on
            </span>
            <div className="flex flex-col leading-relaxed">
              <span className="font-bold text-on-surface text-xs sm:text-sm">
                {session.venues.name}
              </span>
              {session.venues.address && (
                <span className="text-[11px] text-outline mt-0.5">
                  {session.venues.address}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Live Stream URL Link (Hanya jika belum selesai) */}
        {hasLive && !isPast && (() => {
          const ytId = extractYouTubeVideoId(session.stream_url);
          return (
            <div className="flex items-center justify-between pt-2 border-t border-surface-container-high/60">
              <div className="flex items-center gap-2 text-red-600 font-semibold text-xs">
                <span className="material-symbols-outlined text-[18px]">smart_display</span>
                <span>Siaran Langsung</span>
              </div>
              {ytId ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      openStudyMode({
                        videoId: ytId,
                        title: session.title,
                        speakerName: session.speaker_name,
                        channelName: session.venues?.name || session.speaker_name,
                        sessionId: session.id,
                      });
                      onClose();
                    }}
                    className={`items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white shadow-2xs transition-all active:scale-95 cursor-pointer ${
                      !FEATURE_FLAGS.ENABLE_MOBILE_STUDY_NOTES ? 'hidden md:inline-flex' : 'inline-flex'
                    }`}
                    title="Buka Mode Belajar untuk menyimak sambil mencatat faidah"
                  >
                    <span className="material-symbols-outlined text-[15px]">edit_note</span>
                    <span>Mode Belajar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playStream({
                        videoId: ytId,
                        title: session.title,
                        speakerName: session.speaker_name,
                        channelName: session.venues?.name || session.speaker_name,
                      });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-surface-container hover:bg-surface-container-high text-on-surface transition-all active:scale-95 cursor-pointer"
                    title="Tonton di Pemutar Mengambang (PiP)"
                  >
                    <span className="material-symbols-outlined text-[15px] text-red-600">play_circle</span>
                    <span className="hidden sm:inline">Mini</span>
                  </button>
                </div>
              ) : (
                <a
                  href={session.stream_url!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white shadow-2xs transition-colors"
                >
                  <span className="material-symbols-outlined text-[15px]">play_circle</span>
                  <span>Tonton Siaran</span>
                  <span className="material-symbols-outlined text-[12px] opacity-80">open_in_new</span>
                </a>
              )}
            </div>
          );
        })()}
      </div>

      {/* Kehadiran Jamaah (RSVP) */}
      <div className="p-3 rounded-2xl bg-surface-container/60 border border-surface-container-high/70 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-on-surface-variant">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              isPast ? 'bg-surface-container text-outline' : 'bg-primary/10 text-primary'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">groups</span>
          </div>
          <div>
            <span className="block font-bold text-on-surface">
              {totalAttendees} Jamaah
            </span>
            <span className="text-[10px] text-outline">
              {isPast ? 'Tercatat menghadiri kajian' : 'Berencana menghadiri kajian'}
            </span>
          </div>
        </div>

        {isPast ? (
          <button
            type="button"
            disabled
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-surface-container text-on-surface-variant/60 border border-surface-container-high cursor-not-allowed select-none"
            title="Kajian telah selesai, presensi telah ditutup"
          >
            {attending ? (
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px] text-emerald-600">check_circle</span>
                <span>Telah Hadir</span>
              </span>
            ) : (
              <span>Kajian Selesai</span>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleToggleAttendance}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 border ${
              attending
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                : 'bg-surface-container-lowest text-primary hover:bg-primary/10 border-primary/30'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">
              {attending ? 'check_circle' : 'how_to_reg'}
            </span>
            <span>{attending ? 'Saya Hadir' : 'Insya Allah Hadir'}</span>
          </button>
        )}
      </div>

      {/* Pengingat Notifikasi HP (Web Push) - Hanya untuk kajian yang belum selesai */}
      {!isPast && (
        <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]">notifications_active</span>
            </div>
            <div>
              <span className="text-xs font-bold text-on-surface block">Pengingat Notifikasi HP</span>
              <span className="text-[10px] text-outline">Dapatkan alarm push 2 jam sebelum kajian dimulai</span>
            </div>
          </div>
          <NotificationReminderToggle sessionId={session.id} className="w-full sm:w-auto shrink-0 justify-center" />
        </div>
      )}

      {/* ================= TOMBOL AKSI UTAMA DI FOOTER ================= */}
      <div className="pt-4 border-t border-surface-container-high/60 space-y-2">
        {isPast ? (
          /* Khusus Kajian Selesai/Arsip: Hanya Petunjuk Rute Maps yang diaktifkan */
          hasRoute && (
            onStartRoute ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStartRoute(session);
                }}
                className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 py-2.5 px-3 rounded-xl transition-all shadow-md shadow-emerald-600/25 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">directions</span>
                <span>Petunjuk Rute ke Lokasi Masjid</span>
              </button>
            ) : (
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${session.venues?.lat},${session.venues?.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 py-2.5 px-3 rounded-xl transition-all shadow-md shadow-emerald-600/25"
              >
                <span className="material-symbols-outlined text-[16px]">directions</span>
                <span>Petunjuk Rute ke Lokasi Masjid</span>
              </a>
            )
          )
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {hasRoute && (
              onStartRoute ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStartRoute(session);
                  }}
                  className="flex items-center justify-center gap-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 py-2.5 px-3 rounded-xl transition-all shadow-md shadow-emerald-600/25 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">directions</span>
                  <span>Petunjuk Rute</span>
                </button>
              ) : (
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${session.venues?.lat},${session.venues?.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 py-2.5 px-3 rounded-xl transition-all shadow-md shadow-emerald-600/25"
                >
                  <span className="material-symbols-outlined text-[16px]">directions</span>
                  <span>Petunjuk Rute</span>
                </a>
              )
            )}

            {hasDate && (
              <a
                href={gCalUrl.toString()}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 text-xs font-bold text-primary hover:text-on-primary bg-primary/10 hover:bg-primary border border-primary/20 py-2.5 px-3 rounded-xl transition-all active:scale-95 shadow-2xs"
              >
                <span className="material-symbols-outlined text-[16px]">event_available</span>
                <span>Ke Kalender</span>
              </a>
            )}
          </div>
        )}

        <div className="flex items-center gap-2">
          {/* Tombol Bagikan */}
          <button
            type="button"
            onClick={handleShare}
            className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold text-on-surface bg-surface-container hover:bg-surface-container-high border border-surface-container-high py-2 px-3 rounded-xl transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">share</span>
            <span>Bagikan</span>
          </button>

          {/* Tombol Bookmark */}
          <button
            type="button"
            onClick={() => {
              const willBookmark = !bookmarked;
              toggleBookmark(session.id, session);
              if (willBookmark) {
                triggerLoginNudge({ type: 'bookmark', title: session.title });
              }
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold py-2 px-3 rounded-xl border transition-colors cursor-pointer ${
              bookmarked
                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
                : 'bg-surface-container text-on-surface hover:bg-surface-container-high border-surface-container-high'
            }`}
          >
            <span
              className="material-symbols-outlined text-[16px]"
              style={{ fontVariationSettings: bookmarked ? "'FILL' 1" : "'FILL' 0" }}
            >
              bookmark
            </span>
            <span>{bookmarked ? 'Tersimpan' : 'Simpan'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* ====================================================================== */}
      {/* 1. TAMPILAN DESKTOP (md: / 768px ke atas): 2-Kolom Side-by-Side Modal   */}
      {/* ====================================================================== */}
      {isDesktop && createPortal(
        <div
          className="fixed inset-0 z-[99999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 md:p-6 overflow-y-auto animate-in fade-in duration-200"
          onClick={onClose}
        >
          {/* Modal Container: Split Kiri (Poster) & Kanan (Deskripsi) */}
          <div
            className="relative w-full max-w-5xl bg-surface-container-lowest rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden border border-surface-container-high/80 flex flex-col md:flex-row md:h-[90vh] max-h-[94vh] animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* SISI KIRI: POSTER VISUAL */}
            <div className="w-full md:w-1/2 lg:w-[48%] bg-neutral-950 flex flex-col items-center justify-center relative p-3 sm:p-5 select-none shrink-0 md:h-full overflow-hidden">
              {hasPoster ? (
                <>
                  <img
                    src={resolvedPosterUrl!}
                    alt={`Poster ${session.title}`}
                    className={`max-h-[78vh] w-auto h-auto max-w-full object-contain rounded-xl sm:rounded-2xl shadow-2xl transition-transform duration-300 hover:scale-[1.02] ${
                      isPast ? 'grayscale-[30%] brightness-90' : ''
                    }`}
                    onError={() => setImgError(true)}
                  />

                  {/* Tombol Aksi Gambar di Bawah Poster */}
                  <div className="mt-2.5 flex items-center gap-2 z-10">
                    <button
                      type="button"
                      onClick={handleOpenFullImage}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20 transition-all cursor-pointer shadow-md"
                      title="Buka gambar ukuran penuh di tab baru"
                    >
                      <span className="material-symbols-outlined text-[15px]">open_in_new</span>
                      <span>Buka Ukuran Asli</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center text-neutral-400 gap-2 p-8 text-center">
                  <span className="material-symbols-outlined text-[48px] text-neutral-600">
                    image_not_supported
                  </span>
                  <span className="text-xs font-medium">Gambar poster tidak tersedia</span>
                </div>
              )}
            </div>

            {/* SISI KANAN: DESKRIPSI & AKSI */}
            <div className="w-full md:w-1/2 lg:w-[52%] flex flex-col p-4 sm:p-6 overflow-y-auto no-scrollbar justify-between space-y-4 md:h-full">
              <div className="space-y-4">
                {/* Header Badges & Tombol Tutup Desktop */}
                <div className="flex items-center justify-between pb-3 border-b border-surface-container-high/60">
                  {renderBadges()}

                  <button
                    type="button"
                    onClick={onClose}
                    className="flex items-center justify-center w-8 h-8 rounded-full hover:bg-surface-container text-outline hover:text-on-surface transition-colors cursor-pointer shrink-0"
                    title="Tutup Modal"
                    aria-label="Tutup Modal"
                  >
                    <span className="material-symbols-outlined text-[20px]">close</span>
                  </button>
                </div>

                {/* Konten Detail & Aksi */}
                {renderContentDetails()}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* ====================================================================== */}
      {/* 2. TAMPILAN MOBILE (Layar HP): Vaul Bottom Sheet dengan Fullscreen Overlay */}
      {/* ====================================================================== */}
      {!isDesktop && (
        <Drawer.Root
          open={isOpen}
          onOpenChange={(open) => {
            if (!open) onClose();
          }}
          dismissible={true}
        >
          <Drawer.Portal>
            {/* Fullscreen Overlay: Menutupi seluruh layar secara penuh */}
            <Drawer.Overlay className="fixed inset-0 z-[99999] bg-black/60 backdrop-blur-xs" />

            <Drawer.Content className="fixed inset-x-0 bottom-0 z-[99999] flex flex-col h-[92dvh] max-h-[92dvh] bg-surface-container-lowest rounded-t-[28px] shadow-[0_-8px_30px_rgba(0,0,0,0.18)] border-t border-surface-container-high/80 focus:outline-none font-geist">
              {/* Drag Handle Indicator */}
              <div className="w-full flex justify-center pt-3 pb-1.5 shrink-0 cursor-pointer touch-none">
                <Drawer.Handle className="w-12 h-1.5 rounded-full bg-outline/40 hover:bg-outline/60 transition-colors" />
              </div>

              {/* Sticky Header: Badges & Tombol Tutup */}
              <div className="shrink-0 px-4 pb-2.5 border-b border-surface-container-high/60 bg-surface-container-lowest flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1 overflow-x-auto no-scrollbar py-0.5">
                  {renderBadges()}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center text-outline hover:text-on-surface transition-colors cursor-pointer shrink-0"
                  title="Tutup Modal"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>

              <Drawer.Title className="sr-only">{session.title}</Drawer.Title>
              <Drawer.Description className="sr-only">
                Rincian jadwal kajian {session.title} oleh {session.speaker_name}
              </Drawer.Description>

              {/* Scrollable Content Body: scrollable penuh sampai tombol paling bawah */}
              <div className="flex-1 overflow-y-auto px-4 pt-3 pb-[calc(56px+env(safe-area-inset-bottom,24px))] min-h-0 overscroll-contain space-y-4">
                {/* Poster Visual di Mobile (Proporsional di dalam alur scroll) */}
                {hasPoster && (
                  <div className="w-full bg-neutral-950 rounded-2xl p-3 flex flex-col items-center justify-center select-none shrink-0 overflow-hidden shadow-sm">
                    <img
                      src={resolvedPosterUrl!}
                      alt={`Poster ${session.title}`}
                      className={`max-h-[34vh] w-auto h-auto max-w-full object-contain rounded-xl shadow-lg ${
                        isPast ? 'grayscale-[30%] brightness-90' : ''
                      }`}
                      onError={() => setImgError(true)}
                    />
                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleOpenFullImage}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/20 text-white backdrop-blur-md border border-white/20 transition-all cursor-pointer shadow-md"
                        title="Buka gambar ukuran penuh di tab baru"
                      >
                        <span className="material-symbols-outlined text-[15px]">open_in_new</span>
                        <span>Buka Ukuran Asli</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Konten Detail Kajian & Tombol Aksi */}
                {renderContentDetails()}
              </div>
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
      )}

      {/* Share Modal Fallback */}
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        session={session}
      />
    </>
  );
}
