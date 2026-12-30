import type { SVGProps } from 'react';

export type IconName =
  | 'home' | 'searchHeart' | 'book' | 'calendar' | 'records' | 'assistant' | 'lock' | 'unlock'
  | 'settings' | 'check' | 'checkCircle' | 'chevronRight' | 'chevronLeft' | 'plus' | 'trash'
  | 'download' | 'upload' | 'shield' | 'cross' | 'clock' | 'target' | 'journal' | 'note'
  | 'edit' | 'search' | 'close' | 'arrowLeft' | 'sparkle' | 'warning' | 'info' | 'play'
  | 'refresh' | 'bell' | 'printer' | 'heart' | 'users' | 'coins' | 'phone' | 'chart'
  | 'dots' | 'grip' | 'eye' | 'eyeOff' | 'flame' | 'leaf' | 'moon' | 'sun' | 'list' | 'filter'
  | 'chevronDown' | 'key' | 'bookmark' | 'send' | 'mic' | 'pause';

const PATHS: Record<IconName, string> = {
  home: 'M3 10.5 12 3l9 7.5M5.5 9.5V21h13V9.5',
  searchHeart: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 4.5 4.5M8.6 9.2c.7-1 2.1-1 2.7 0 .6 1-.3 2-1.4 2.9-1.1-.9-2-1.9-1.3-2.9Z',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5ZM19 18v3H6.5A2.5 2.5 0 0 1 4 18.5M8 7h7M8 11h5',
  calendar: 'M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-11ZM8 2.5V6m8-3.5V6M4 10h16M8 14h3M8 17h6',
  records: 'M6 3.5h9l3.5 3.5v13.5H6V3.5Zm3 6h6m-6 4h6m-6 4h3',
  assistant: 'M12 3.5c4.4 0 7 2.7 7 6.4 0 3.7-2.6 6.4-7 6.4-.8 0-1.6-.1-2.3-.3L5.5 18l.7-3.2C5.1 13.6 5 12 5 9.9 5 6.2 7.6 3.5 12 3.5Zm-2.6 5.2c.9-.9 2.3-.9 3.1 0M9.5 12.2h5',
  lock: 'M6.5 10.5V8a5.5 5.5 0 0 1 11 0v2.5M5 10.5h14V21H5V10.5Zm7 4v2.5',
  unlock: 'M6.5 10.5V8a5.5 5.5 0 0 1 10.4-2.4M5 10.5h14V21H5V10.5Zm7 4v2.5',
  settings: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Zm8-3.2c0 .6-.1 1.1-.2 1.6l2 1.5-2 3.4-2.3-1a8 8 0 0 1-2.7 1.6L14.4 22h-4l-.4-2.5a8 8 0 0 1-2.7-1.6l-2.3 1-2-3.4 2-1.5a8.8 8.8 0 0 1 0-3.2l-2-1.5 2-3.4 2.3 1a8 8 0 0 1 2.7-1.6L10.4 2h4l.4 2.5a8 8 0 0 1 2.7 1.6l2.3-1 2 3.4-2 1.5c.1.5.2 1 .2 1.6Z',
  check: 'm4.5 12.5 5 5 10-11',
  checkCircle: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-3.6 9.2 2.6 2.6 4.6-5',
  chevronRight: 'm9 5 7 7-7 7',
  chevronLeft: 'm15 5-7 7 7 7',
  chevronDown: 'm5 9 7 7 7-7',
  plus: 'M12 5v14M5 12h14',
  trash: 'M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v6m4-6v6',
  download: 'M12 3.5v11m0 0 4-4m-4 4-4-4M4.5 17v3.5h15V17',
  upload: 'M12 15V4m0 0 4 4m-4-4-4 4M4.5 17v3.5h15V17',
  shield: 'M12 3 5 5.5v6c0 4.5 3 8.2 7 9.5 4-1.3 7-5 7-9.5v-6L12 3Zm-2.6 8.8 2 2 3.6-4',
  cross: 'M12 3v18M7 8h10',
  clock: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17ZM12 7.5V12l3.2 2',
  target: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Zm0 4.2a4.3 4.3 0 1 0 0 8.6 4.3 4.3 0 0 0 0-8.6Zm0 3.1a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z',
  journal: 'M5 4.5A1.5 1.5 0 0 1 6.5 3H18v18H6.5A1.5 1.5 0 0 1 5 19.5v-15ZM8 3v18M11 8h4m-4 4h4',
  note: 'M5 4h9l5 5v11H5V4Zm9 0v5h5M8 13h7m-7 4h4',
  edit: 'M4.5 19.5h4L20 8a2.1 2.1 0 0 0-3-3L5.5 16.5l-1 3ZM15 6l3 3',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 4.5 4.5',
  close: 'M6 6l12 12M18 6 6 18',
  arrowLeft: 'M20 12H4m0 0 6-6m-6 6 6 6',
  sparkle: 'M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18l-1.8-5.4L4.5 10.8 10.2 9 12 3.5ZM18.5 16l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z',
  warning: 'M12 3.5 21 20H3l9-16.5Zm0 4.8v5.4m0 3.1v.2',
  info: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Zm0 4v.2m0 3.3v5.5',
  play: 'M8 5.5 19 12 8 18.5v-13Z',
  refresh: 'M20 11a8 8 0 1 0-2 6M20 5v6h-6',
  bell: 'M6.5 10a5.5 5.5 0 0 1 11 0c0 4 1.5 5.5 1.5 5.5H5s1.5-1.5 1.5-5.5ZM10 19a2.2 2.2 0 0 0 4 0',
  printer: 'M7 8V3.5h10V8M7 17H4.5V8h15v9H17M7 13h10v7.5H7V13Z',
  heart: 'M12 20s-7.5-4.6-7.5-9.4A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.5 3C19.5 15.4 12 20 12 20Z',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7.5 0a3 3 0 1 0 0-6M2.5 20v-1.5A5.5 5.5 0 0 1 8 13h2a5.5 5.5 0 0 1 5.5 5.5V20m1-6.8a5 5 0 0 1 4 4.8V20',
  coins: 'M8 12.5c3 0 5.5-1.3 5.5-3S11 6.5 8 6.5 2.5 7.8 2.5 9.5 5 12.5 8 12.5Zm-5.5-3v6c0 1.7 2.5 3 5.5 3s5.5-1.3 5.5-3v-6M15.5 8.7c2.3.4 4 1.6 4 3.1v6c0 1.7-2.5 3-5.5 3-1.6 0-3.1-.4-4.1-1',
  phone: 'M7 3.5h10v17H7v-17Zm4 14h2',
  chart: 'M4 20V4m0 16h16M8 16v-4m4 4V8m4 8v-6',
  dots: 'M6 12h.2M12 12h.2M18 12h.2',
  grip: 'M9 7h.2M15 7h.2M9 12h.2M15 12h.2M9 17h.2M15 17h.2',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Zm9.5 2.6a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z',
  eyeOff: 'M4 4l16 16M9.9 5.9A9.7 9.7 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.2 4M6.3 8.2A16.8 16.8 0 0 0 2.5 12S6 18.5 12 18.5c1 0 2-.2 2.8-.5',
  flame: 'M12 21c3.6 0 6-2.4 6-5.7 0-4.3-4.3-6.1-4.3-9.6-2.6 1.2-4 3.6-4 5.6 0 1-.4 1.7-1.2 1.7-.9 0-1.5-.8-1.5-2C5.6 12.4 6 13.9 6 15.3 6 18.6 8.4 21 12 21Z',
  leaf: 'M20 4c-8 0-14 4.5-14 11 0 2 .6 3.6 1.5 5M6 20c0-3 1.5-6 4-8.5',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z',
  sun: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9ZM12 2.5v2m0 15v2M2.5 12h2m15 0h2M5.2 5.2l1.4 1.4m10.8 10.8 1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.2M4 12h.2M4 18h.2',
  filter: 'M3.5 5.5h17l-6.5 7.5v6l-4-2v-4L3.5 5.5Z',
  key: 'M15 8.5a4.5 4.5 0 1 1-4.4 5.4L3.5 21v-3.5h3V14h3v-1.6',
  bookmark: 'M6.5 3.5h11v17l-5.5-4-5.5 4v-17Z',
  send: 'M21 3 10.5 13.5M21 3l-6.5 18-4-8.5L2 8.5 21 3Z',
  mic: 'M12 3.5a3 3 0 0 0-3 3V12a3 3 0 0 0 6 0V6.5a3 3 0 0 0-3-3ZM6 11.5a6 6 0 0 0 12 0M12 17.5V21m-3 0h6',
  pause: 'M8 5v14M16 5v14',
};

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName;
  size?: number;
  strokeWidth?: number;
}

export function Icon({ name, size = 22, strokeWidth = 1.7, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="nz-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F3D68A" />
          <stop offset="0.5" stopColor="#C9A227" />
          <stop offset="1" stopColor="#9C7A18" />
        </linearGradient>
      </defs>
      <g fill="url(#nz-gold)">
        <rect x="21" y="12" width="6" height="24" rx="1.4" />
        <rect x="12" y="21" width="24" height="6" rx="1.4" />
        <rect x="22.2" y="8.5" width="3.6" height="4" rx="1" />
        <rect x="22.2" y="35.5" width="3.6" height="4" rx="1" />
        <rect x="8.5" y="22.2" width="4" height="3.6" rx="1" />
        <rect x="35.5" y="22.2" width="4" height="3.6" rx="1" />
      </g>
      <circle cx="24" cy="24" r="3.4" fill="none" stroke="#0f0a04" strokeOpacity="0.35" strokeWidth="1.2" />
    </svg>
  );
}
