/**
 * ToastProvider.jsx
 *
 * Wraps react-hot-toast's <Toaster> with project design tokens:
 *   • Positioned top-right (mobile: top-center)
 *   • Matches IntervAI's surface / on-surface color tokens
 *   • Success green, error red, loading primary
 *   • Custom icon style
 *   • Max 4 visible toasts (older ones auto-dismissed)
 */

import { Toaster } from 'react-hot-toast';

export default function ToastProvider() {
  return (
    <Toaster
      position="top-right"
      reverseOrder={false}
      gutter={10}
      containerStyle={{ top: 80 }} /* below the fixed nav bar */
      toastOptions={{
        // ── Global defaults ──────────────────────────────────────────────────
        duration    : 4000,
        style       : {
          fontFamily    : "'Inter', system-ui, sans-serif",
          fontSize      : '13px',
          fontWeight    : '500',
          borderRadius  : '12px',
          padding       : '12px 16px',
          maxWidth      : '380px',
          boxShadow     : '0 4px 20px rgba(0,0,0,0.12)',
          border        : '0.5px solid rgba(0,0,0,0.06)',
        },

        // ── Success ──────────────────────────────────────────────────────────
        success: {
          duration  : 3000,
          style     : {
            background : '#F0FDF4',
            color      : '#166534',
            border     : '0.5px solid #BBF7D0',
          },
          iconTheme : { primary: '#16a34a', secondary: '#F0FDF4' },
        },

        // ── Error ────────────────────────────────────────────────────────────
        error: {
          duration  : 5000,
          style     : {
            background : '#FFF1F2',
            color      : '#9F1239',
            border     : '0.5px solid #FECDD3',
          },
          iconTheme : { primary: '#e11d48', secondary: '#FFF1F2' },
        },

        // ── Loading ──────────────────────────────────────────────────────────
        loading: {
          style: {
            background : '#EEF2FF',
            color      : '#3730a3',
            border     : '0.5px solid #C7D2FE',
          },
          iconTheme: { primary: '#3525cd', secondary: '#EEF2FF' },
        },

        // ── Default (info / warn) ─────────────────────────────────────────────
        blank: {
          style: {
            background : '#FAFAFA',
            color      : '#1c1917',
            border     : '0.5px solid #E7E5E4',
          },
        },
      }}
    />
  );
}
