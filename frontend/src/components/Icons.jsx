const PATHS = {
  pin: (
    <>
      <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.6" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </>
  ),
  home: <path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2v-9Z" />,
  bed: (
    <>
      <path d="M3 18v-9m0 5h18v4M3 14h18V9a2 2 0 0 0-2-2H9v7" />
      <circle cx="6.5" cy="11" r="1.5" />
    </>
  ),
  sofa: (
    <>
      <path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3" />
      <path d="M3 12a2 2 0 0 1 2 2v4h14v-4a2 2 0 1 1 4 0v4a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2Z" transform="translate(0 -1)" />
      <path d="M6 18v2m12-2v2" />
    </>
  ),
  wifi: (
    <>
      <path d="M2.5 8.5a16 16 0 0 1 19 0M5.5 12a11 11 0 0 1 13 0M8.5 15.5a6 6 0 0 1 7 0" />
      <circle cx="12" cy="19" r="1" />
    </>
  ),
  food: (
    <>
      <path d="M6 3v8a2 2 0 0 0 4 0V3M8 11v10M17 3c-1.5 2-2 4-2 6s.5 3 2 3 2-1 2-3-.5-4-2-6Zm0 9v9" />
    </>
  ),
  parking: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <path d="M10 17V8h3a3 3 0 0 1 0 6h-3" />
    </>
  ),
  ac: (
    <>
      <rect x="3" y="5" width="18" height="9" rx="3" />
      <path d="M7 10h10M7 18c0-2 1.5-2 1.5-4M12 18c0-2 1.5-2 1.5-4M17 18c0-2 1.5-2 1.5-4" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  bolt: <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />,
  gym: (
    <>
      <path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12" />
    </>
  ),
  bus: (
    <>
      <rect x="4" y="3" width="16" height="14" rx="3" />
      <path d="M4 10h16M8 21v-2m8 2v-2" />
      <circle cx="8" cy="14" r="0.8" />
      <circle cx="16" cy="14" r="0.8" />
    </>
  ),
  laundry: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="3" />
      <circle cx="12" cy="14" r="4" />
      <path d="M8 6h.01M11 6h.01" />
    </>
  ),
  lift: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="3" />
      <path d="M12 3v18M8 9l1.5-2L11 9M13 15l1.5 2L16 15" />
    </>
  ),
  water: <path d="M12 3s6 6.4 6 10.5A6 6 0 0 1 6 13.5C6 9.4 12 3 12 3Z" />,
  broom: (
    <>
      <path d="m14 4 6 6M16 6l-7 7" />
      <path d="M9 13c-3 1-5 4-5 8 4 0 7-2 8-5l-3-3Z" />
    </>
  ),
  cctv: (
    <>
      <path d="M4 7l12-3 2 6-12 3-2-6Z" />
      <path d="M6 13v4a2 2 0 0 0 2 2h2M18 8l3 1M12 14v3" />
    </>
  ),
  balcony: (
    <>
      <path d="M4 21v-6a8 8 0 0 1 16 0v6M2 21h20M8 15v6M16 15v6M12 15v6" />
    </>
  ),
  heart: <path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 1 0-7.1 7.1L12 21l8.8-8.3a5 5 0 0 0 0-7.1Z" />,
  compare: (
    <>
      <path d="M4 7h7M4 17h7M17 4v16M14 7l3-3 3 3M14 17l3 3 3-3" />
    </>
  ),
  "arrow-right": <path d="M4 12h16m-6-6 6 6-6 6" />,
  "arrow-left": <path d="M20 12H4m6-6-6 6 6 6" />,
  "arrow-up-right": <path d="M7 17 17 7M8 7h9v9" />,
  check: <path d="m4 12 5 5L20 6" />,
  star: <path d="m12 3 2.8 5.9 6.2.9-4.5 4.5 1.1 6.4L12 17.6 6.4 20.7l1.1-6.4L3 9.8l6.2-.9L12 3Z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M8 3v4m8-4v4M3 10h18" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 21c0-3.6 3-6.5 6.5-6.5s6.5 2.9 6.5 6.5" />
      <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2.1.7 3.5 2.5 3.5 5" />
    </>
  ),
  bell: (
    <>
      <path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6Z" />
      <path d="M10 20a2.2 2.2 0 0 0 4 0" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V4M4 20h16" />
      <path d="M8 16v-4m4 4V8m4 8v-6" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  edit: (
    <>
      <path d="M4 20h4l11-11a2.8 2.8 0 0 0-4-4L4 16v4Z" />
      <path d="m14 6 4 4" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13M10 11v5m4-5v5" />
    </>
  ),
  logout: <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l-4 4 4 4M6 12h10" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  sparkles: (
    <>
      <path d="M12 3l1.7 4.8L18.5 9.5 13.7 11.2 12 16l-1.7-4.8L5.5 9.5l4.8-1.7L12 3Z" />
      <path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8L18 15Z" />
    </>
  ),
  "shield-check": (
    <>
      <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
      <path d="m9 11.5 2 2 4-4" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="6" width="18" height="14" rx="3" />
      <path d="M3 10h18M16 15h2" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="8" r="4" />
      <path d="m11 11 9 9m-3-3 2-2m-5-1 2-2" />
    </>
  ),
  doc: (
    <>
      <path d="M6 3h8l4 4v14H6V3Z" />
      <path d="M14 3v5h4M9 13h6M9 17h4" />
    </>
  ),
  filter: <path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z" />,
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </>
  ),
  list: <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  map: (
    <>
      <path d="m9 4 6 2 6-2v14l-6 2-6-2-6 2V6l6-2Z" />
      <path d="M9 4v14M15 6v14" />
    </>
  ),
  play: <path d="M8 5v14l11-7L8 5Z" />,
  phone: <path d="M6 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2Z" />,
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </>
  ),
  alert: (
    <>
      <path d="M12 3 2 21h20L12 3Z" />
      <path d="M12 9v5M12 18h.01" />
    </>
  ),
  building: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M9 7h.01M15 7h.01M9 11h.01M15 11h.01M9 15h.01M15 15h.01M10 21v-3h4v3" />
    </>
  ),
  sliders: <path d="M4 8h10M18 8h2M4 16h4M12 16h8M14 5v6M8 13v6" />,
  refresh: <path d="M20 11a8 8 0 1 0-2.3 6M20 5v6h-6" />,
  eye: (
    <>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  send: <path d="m4 12 16-8-6 16-3-6-7-2Z" />,
  pg: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M3 12h18M9 4v8M15 12v8" />
    </>
  ),
  hostel: (
    <>
      <path d="M3 21V8l9-5 9 5v13M3 21h18M8 21v-7h8v7" />
      <path d="M8 9h.01M12 9h.01M16 9h.01" />
    </>
  ),
  room: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M8 21v-6h8v6M9 7h.01M15 7h.01" />
    </>
  ),
  shared: (
    <>
      <circle cx="8" cy="8" r="3" />
      <circle cx="17" cy="9" r="2.4" />
      <path d="M2.5 20c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5M15 14c2.8 0 5 1.8 5 4.5" />
    </>
  ),
  one: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M9 21v-5h6v5M9 8h6" />
    </>
  ),
  two: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M12 3v18M7 8h.01M17 8h.01M7 12h.01M17 12h.01M7 16h.01M17 16h.01" />
    </>
  ),
  house: (
    <>
      <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10Z" />
      <path d="M9 21v-7h6v7" />
    </>
  ),
  google: (
    <>
      <path d="M21 12.2c0-.7-.1-1.4-.2-2H12v3.8h5c-.2 1.2-.9 2.2-1.8 2.9v2.4h3c1.8-1.6 2.8-4 2.8-7.1Z" />
      <path d="M12 21c2.6 0 4.7-.9 6.3-2.3l-3-2.4c-.9.6-2 .9-3.3.9-2.5 0-4.6-1.7-5.4-4H3.5v2.5A9 9 0 0 0 12 21Z" />
      <path d="M6.6 13.2a5.4 5.4 0 0 1 0-3.4V7.3H3.5a9 9 0 0 0 0 8.4l3.1-2.5Z" />
      <path d="M12 6.4c1.4 0 2.7.5 3.7 1.4l2.7-2.7A9 9 0 0 0 3.5 7.3l3.1 2.5c.8-2.3 2.9-3.4 5.4-3.4Z" />
    </>
  ),
};

export function Icon({ name, size = 20, className = "", strokeWidth = 1.7 }) {
  const content = PATHS[name] || PATHS.info;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {content}
    </svg>
  );
}
