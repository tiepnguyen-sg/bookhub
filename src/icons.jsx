import React from 'react';

const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

export function Icon({ name }) {
  if (name === 'book') return <svg viewBox="0 0 32 32" {...common}><path d="M16 27c-4-3-8-3-13-2V5c5-1 9 0 13 3 4-3 8-4 13-3v20c-5-1-9-1-13 2Z"/><path d="M16 8v19"/></svg>;
  if (name === 'bag') return <svg viewBox="0 0 24 24" {...common}><path d="M4 8h16l-1 12H5L4 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>;
  if (name === 'search') return <svg viewBox="0 0 24 24" {...common}><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>;
  if (name === 'menu') return <svg viewBox="0 0 24 24" {...common}><path d="M3 6h18M3 12h18M3 18h18"/></svg>;
  if (name === 'close') return <svg viewBox="0 0 24 24" {...common}><path d="M5 5l14 14M19 5 5 19"/></svg>;
  if (name === 'arrow') return <svg viewBox="0 0 24 24" {...common}><path d="M4 12h16m-6-6 6 6-6 6"/></svg>;
  if (name === 'left') return <svg viewBox="0 0 24 24" {...common}><path d="M20 12H4m6-6-6 6 6 6"/></svg>;
  if (name === 'sliders') return <svg viewBox="0 0 24 24" {...common}><path d="M4 5h16M4 12h16M4 19h16"/><circle cx="9" cy="5" r="2" fill="var(--paper)"/><circle cx="16" cy="12" r="2" fill="var(--paper)"/><circle cx="8" cy="19" r="2" fill="var(--paper)"/></svg>;
  if (name === 'user') return <svg viewBox="0 0 24 24" {...common}><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.4-4 3-6 7-6s6.6 2 7 6"/></svg>;
  if (name === 'trash') return <svg viewBox="0 0 24 24" {...common}><path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 11v6m4-6v6"/></svg>;
  if (name === 'lock') return <svg viewBox="0 0 24 24" {...common}><rect x="5" y="10" width="14" height="11" rx="1"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/></svg>;
  if (name === 'truck') return <svg viewBox="0 0 24 24" {...common}><path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>;
  if (name === 'heart') return <svg viewBox="0 0 24 24" {...common}><path d="M20.8 8.1c0 4.4-8.8 10.8-8.8 10.8S3.2 12.5 3.2 8.1A4.8 4.8 0 0 1 12 5.6a4.8 4.8 0 0 1 8.8 2.5Z"/></svg>;
  return null;
}
