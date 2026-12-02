import React, { useState, useEffect, useRef, useMemo, createContext, useContext } from 'react';
import {
  Droplets, MapPin, AlertTriangle, ShieldCheck, CheckCircle2, Clock, Search,
  Menu, X, PlusCircle, Map as MapIcon, List, Filter, Share2, ThumbsUp,
  Bell, User, LogOut, Shield, Users, Phone, Mail, FileText, Download,
  Upload, Trash2, Edit3, Eye, ChevronDown, ChevronUp, Navigation,
  Info, Activity, CheckSquare, Square, Radio, Compass, Layers,
  ArrowRight, Lock, Unlock, Database, Copy, Check, ExternalLink,
  HeartHandshake, Siren, CloudRain, Building2, Waves, HelpCircle
} from 'lucide-react';

// ============================================================================
// 1. TYPES & INTERFACES (Aligned with the 7 Supabase Tables)
// ============================================================================

export type UserRole = 'citizen' | 'admin';
export type SeverityLevel = 'Low' | 'Moderate' | 'High' | 'Critical';
export type IncidentStatus = 'Active' | 'Investigating' | 'Resolved';
export type VerificationStatus = 'Unverified' | 'Verified' | 'Rejected';
export type FloodType =
  | 'Road Waterlogging'
  | 'Urban Flooding'
  | 'River Overflow'
  | 'Drainage Overflow'
  | 'Lake Overflow'
  | 'Heavy Rainfall'
  | 'Other';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
  notification_prefs?: {
    email_alerts: boolean;
    in_app_alerts: boolean;
    subscribed_areas: string[];
  };
}

export interface OfficialUpdate {
  id: string;
  author: string;
  message: string;
  created_at: string;
}

export interface FloodReport {
  id: string; // e.g. FW-2026-1001
  user_id: string;
  title: string;
  flood_type: FloodType;
  severity: SeverityLevel;
  description: string;
  location_name: string;
  latitude: number;
  longitude: number;
  image_urls: string[];
  road_blocked: boolean;
  homes_affected: boolean;
  people_stranded: boolean;
  assistance_required: boolean;
  status: IncidentStatus;
  verification_status: VerificationStatus;
  reporter_name?: string;
  reporter_contact?: string; // Private: never shown publicly
  is_demo?: boolean;
  official_updates?: OfficialUpdate[];
  created_at: string;
  updated_at: string;
}

export interface ReportConfirmation {
  id: string;
  report_id: string;
  user_id: string;
  created_at: string;
}

export interface FloodAlert {
  id: string;
  title: string;
  description: string;
  affected_area: string;
  severity: SeverityLevel;
  category: 'Critical Flood Alert' | 'High-Risk Warning' | 'New Incident' | 'Weather Safety' | 'Resolved Announcement';
  safety_instructions: string[];
  created_at: string;
  expires_at: string;
  is_active: boolean;
  is_demo?: boolean;
}

export interface UserNotification {
  id: string;
  user_id: string;
  alert_id: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface VolunteerApplication {
  id: string;
  user_id?: string;
  full_name: string;
  email: string;
  city: string;
  interest: string;
  availability: string;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

// ============================================================================
// 2. CUSTOM SVG SCENE GENERATORS (Zero Broken External Images)
// ============================================================================

const makeFloodSceneSvg = (
  skyTop: string,
  skyBottom: string,
  waterColor: string,
  accentColor: string,
  label: string,
  rainIntensity: number = 12
): string => {
  const rainLines = Array.from({ length: rainIntensity })
    .map((_, i) => {
      const x = 25 + ((i * 53) % 550);
      const y = 20 + ((i * 37) % 140);
      return `<line x1="${x}" y1="${y}" x2="${x - 8}" y2="${y + 22}" stroke="rgba(255,255,255,0.45)" stroke-width="1.8" stroke-linecap="round"/>`;
    })
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 360">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${skyTop}"/>
        <stop offset="100%" stop-color="${skyBottom}"/>
      </linearGradient>
      <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${waterColor}"/>
        <stop offset="100%" stop-color="#0B253A"/>
      </linearGradient>
    </defs>
    <rect width="600" height="360" fill="url(#sky)"/>
    <g opacity="0.25" fill="#ffffff">
      <circle cx="110" cy="65" r="38"/><circle cx="150" cy="65" r="46"/><circle cx="195" cy="70" r="34"/>
      <circle cx="420" cy="58" r="40"/><circle cx="465" cy="55" r="50"/><circle cx="515" cy="66" r="34"/>
    </g>
    ${rainLines}
    <!-- Urban Skyline -->
    <rect x="35" y="135" width="70" height="105" rx="4" fill="#102A43"/>
    <rect x="115" y="110" width="85" height="130" rx="4" fill="#1D3557"/>
    <rect x="210" y="150" width="60" height="90" rx="4" fill="#102A43"/>
    <rect x="285" y="95" width="95" height="145" rx="4" fill="#16324F"/>
    <rect x="395" y="130" width="75" height="110" rx="4" fill="#102A43"/>
    <rect x="480" y="145" width="85" height="95" rx="4" fill="#1D3557"/>
    <!-- Building Windows -->
    <g fill="#F4A261" opacity="0.75">
      <rect x="50" y="152" width="12" height="14" rx="1"/><rect x="75" y="152" width="12" height="14" rx="1"/>
      <rect x="50" y="178" width="12" height="14" rx="1"/><rect x="132" y="128" width="14" height="16" rx="1"/>
      <rect x="162" y="128" width="14" height="16" rx="1"/><rect x="132" y="158" width="14" height="16" rx="1"/>
      <rect x="305" y="115" width="16" height="16" rx="1"/><rect x="340" y="115" width="16" height="16" rx="1"/>
      <rect x="305" y="146" width="16" height="16" rx="1"/><rect x="415" y="148" width="14" height="14" rx="1"/>
    </g>
    <!-- Streetlamp & Warning Beacon -->
    <line x1="255" y1="145" x2="255" y2="240" stroke="#627D98" stroke-width="4"/>
    <circle cx="255" cy="145" r="7" fill="${accentColor}"/>
    <!-- Floodwater Surface -->
    <rect x="0" y="232" width="600" height="128" fill="url(#water)"/>
    <!-- Ripples -->
    <path d="M 0 255 Q 75 245 150 255 T 300 255 T 450 255 T 600 255" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="3"/>
    <path d="M 0 285 Q 90 274 180 285 T 360 285 T 540 285 T 660 285" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2.5"/>
    <path d="M 30 318 Q 120 308 210 318 T 390 318 T 570 318" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2"/>
    <!-- Partially Submerged Vehicle Silhouette -->
    <rect x="355" y="220" width="92" height="24" rx="6" fill="#E63946"/>
    <path d="M 372 220 L 385 204 L 424 204 L 436 220 Z" fill="#C1121F"/>
    <rect x="387" y="208" width="15" height="10" rx="2" fill="#BAE6FD"/>
    <rect x="406" y="208" width="15" height="10" rx="2" fill="#BAE6FD"/>
    <rect x="0" y="238" width="600" height="8" fill="${waterColor}" opacity="0.65"/>
    <!-- Scene Tag -->
    <rect x="16" y="16" width="215" height="28" rx="14" fill="rgba(16,42,67,0.82)"/>
    <text x="30" y="34" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="#E0F2FE">${label}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const DEMO_IMAGES = {
  silkBoard: makeFloodSceneSvg('#1E3A5F', '#33658A', '#168AAD', '#E63946', 'DEMO SCENE • Arterial Waterlogging', 18),
  bellandur: makeFloodSceneSvg('#102A43', '#243B53', '#0F766E', '#F4A261', 'DEMO SCENE • Lake Spillway Surge', 14),
  koramangala: makeFloodSceneSvg('#1B3B5A', '#486581', '#168AAD', '#EAB308', 'DEMO SCENE • Storm Drain Overflow', 12),
  hebbal: makeFloodSceneSvg('#0B253A', '#1D3557', '#0E7490', '#E63946', 'DEMO SCENE • Underpass Submersion', 20),
  whitefield: makeFloodSceneSvg('#243B53', '#627D98', '#2A9D8F', '#22B8CF', 'DEMO SCENE • Surface Runoff', 8),
  indiranagar: makeFloodSceneSvg('#1D3557', '#457B9D', '#168AAD', '#F4A261', 'DEMO SCENE • Residential Street Flood', 15),
};

// ============================================================================
// 3. INITIAL DEMONSTRATION DATA (Clearly Tagged as Demo Data)
// ============================================================================

const INITIAL_USERS: Profile[] = [
  {
    id: 'usr-citizen-1',
    full_name: 'Aarav Sharma',
    email: 'citizen@floodwatch.demo',
    role: 'citizen',
    created_at: '2026-10-12T08:30:00Z',
    notification_prefs: {
      email_alerts: true,
      in_app_alerts: true,
      subscribed_areas: ['Koramangala', 'Bellandur', 'Silk Board'],
    },
  },
  {
    id: 'usr-admin-1',
    full_name: 'Dr. Meera Nair (Coord.)',
    email: 'admin@floodwatch.demo',
    role: 'admin',
    created_at: '2026-09-01T09:00:00Z',
    notification_prefs: {
      email_alerts: true,
      in_app_alerts: true,
      subscribed_areas: ['All Bengaluru Zones'],
    },
  },
  {
    id: 'usr-citizen-2',
    full_name: 'Priya Menon',
    email: 'priya.m@floodwatch.demo',
    role: 'citizen',
    created_at: '2026-11-02T14:15:00Z',
    notification_prefs: {
      email_alerts: false,
      in_app_alerts: true,
      subscribed_areas: ['Hebbal', 'Whitefield'],
    },
  },
];

const INITIAL_REPORTS: FloodReport[] = [
  {
    id: 'FW-2026-1042',
    user_id: 'usr-citizen-1',
    title: 'Severe Waterlogging at Silk Board Junction Underpass',
    flood_type: 'Urban Flooding',
    severity: 'Critical',
    description:
      'Knee-deep to waist-deep water accumulated across the lower ramp toward Hosur Road following intense 90-minute cloudburst. Two-wheelers and compact cars are stalled. Traffic is backed up over 2 km.',
    location_name: 'Silk Board Junction, Bengaluru',
    latitude: 12.9177,
    longitude: 77.6238,
    image_urls: [DEMO_IMAGES.silkBoard, DEMO_IMAGES.hebbal],
    road_blocked: true,
    homes_affected: false,
    people_stranded: true,
    assistance_required: true,
    status: 'Active',
    verification_status: 'Verified',
    reporter_name: 'Aarav Sharma',
    reporter_contact: '+91-90000-00001 (Private)',
    is_demo: true,
    official_updates: [
      {
        id: 'upd-1',
        author: 'FloodWatch Response Admin',
        message: 'Verified via multiple citizen confirmations. Traffic diversion advisory issued for Outer Ring Road.',
        created_at: '2026-12-02T16:40:00Z',
      },
      {
        id: 'upd-2',
        author: 'FloodWatch Response Admin',
        message: 'High-capacity dewatering pumps deployed near the eastern service lane.',
        created_at: '2026-12-02T17:15:00Z',
      },
    ],
    created_at: '2026-12-02T16:15:00Z',
    updated_at: '2026-12-02T17:15:00Z',
  },
  {
    id: 'FW-2026-1041',
    user_id: 'usr-citizen-2',
    title: 'Bellandur Lake Spillway Overflow onto Service Road',
    flood_type: 'Lake Overflow',
    severity: 'High',
    description:
      'Water overflowing from the stormwater channel adjacent to Bellandur Lake is spilling onto the EcoSpace service lane. Drainage grates are blocked with debris.',
    location_name: 'Bellandur Outer Ring Road, Bengaluru',
    latitude: 12.9279,
    longitude: 77.6762,
    image_urls: [DEMO_IMAGES.bellandur],
    road_blocked: true,
    homes_affected: true,
    people_stranded: false,
    assistance_required: true,
    status: 'Investigating',
    verification_status: 'Verified',
    reporter_name: 'Priya Menon',
    reporter_contact: '+91-90000-00002 (Private)',
    is_demo: true,
    official_updates: [
      {
        id: 'upd-3',
        author: 'FloodWatch Response Admin',
        message: 'Field volunteer team dispatched to inspect stormwater culvert blockage.',
        created_at: '2026-12-02T15:10:00Z',
      },
    ],
    created_at: '2026-12-02T14:30:00Z',
    updated_at: '2026-12-02T15:10:00Z',
  },
  {
    id: 'FW-2026-1040',
    user_id: 'usr-citizen-1',
    title: 'Storm Drain Backflow in Koramangala 4th Block',
    flood_type: 'Drainage Overflow',
    severity: 'Moderate',
    description:
      'Persistent rainfall has caused backflow from the 80 Feet Road storm drain. Ankle-deep water covering sidewalks and ground-floor parking entrances.',
    location_name: 'Koramangala 4th Block, Bengaluru',
    latitude: 12.9352,
    longitude: 77.6245,
    image_urls: [DEMO_IMAGES.koramangala],
    road_blocked: false,
    homes_affected: true,
    people_stranded: false,
    assistance_required: false,
    status: 'Active',
    verification_status: 'Unverified',
    reporter_name: 'Aarav Sharma',
    is_demo: true,
    official_updates: [],
    created_at: '2026-12-02T13:05:00Z',
    updated_at: '2026-12-02T13:05:00Z',
  },
  {
    id: 'FW-2026-1039',
    user_id: 'usr-citizen-2',
    title: 'Hebbal Flyover Down-Ramp Submerged',
    flood_type: 'Road Waterlogging',
    severity: 'Critical',
    description:
      'Deep water pooling at the base of the airport-bound down-ramp. Visibility is very low and several vehicles have hydroplaned.',
    location_name: 'Hebbal Flyover Junction, Bengaluru',
    latitude: 13.0358,
    longitude: 77.5970,
    image_urls: [DEMO_IMAGES.hebbal],
    road_blocked: true,
    homes_affected: false,
    people_stranded: true,
    assistance_required: true,
    status: 'Active',
    verification_status: 'Verified',
    reporter_name: 'Priya Menon',
    is_demo: true,
    official_updates: [
      {
        id: 'upd-4',
        author: 'FloodWatch Response Admin',
        message: 'Confirmed high-risk zone. Commuters advised to take alternative Hennur route.',
        created_at: '2026-12-02T12:20:00Z',
      },
    ],
    created_at: '2026-12-02T11:45:00Z',
    updated_at: '2026-12-02T12:20:00Z',
  },
  {
    id: 'FW-2026-1038',
    user_id: 'usr-citizen-1',
    title: 'Minor Surface Waterlogging near ITPL Main Gate',
    flood_type: 'Heavy Rainfall',
    severity: 'Low',
    description:
      'Shallow water pooling along the left-most lane after heavy afternoon showers. Traffic is slow-moving but passable.',
    location_name: 'Whitefield ITPL Main Road, Bengaluru',
    latitude: 12.9850,
    longitude: 77.7366,
    image_urls: [DEMO_IMAGES.whitefield],
    road_blocked: false,
    homes_affected: false,
    people_stranded: false,
    assistance_required: false,
    status: 'Resolved',
    verification_status: 'Verified',
    reporter_name: 'Aarav Sharma',
    is_demo: true,
    official_updates: [
      {
        id: 'upd-5',
        author: 'FloodWatch Response Admin',
        message: 'Drainage cleared and standing water receded completely. Road is normal.',
        created_at: '2026-12-01T19:00:00Z',
      },
    ],
    created_at: '2026-12-01T15:20:00Z',
    updated_at: '2026-12-01T19:00:00Z',
  },
  {
    id: 'FW-2026-1037',
    user_id: 'usr-citizen-2',
    title: 'Indiranagar 100 Feet Road Cross-Street Flooding',
    flood_type: 'Urban Flooding',
    severity: 'High',
    description:
      'Water entering basement shops along 12th Main junction. Sandbags are being placed by local residents.',
    location_name: 'Indiranagar 12th Main, Bengaluru',
    latitude: 12.9718,
    longitude: 77.6412,
    image_urls: [DEMO_IMAGES.indiranagar],
    road_blocked: true,
    homes_affected: true,
    people_stranded: false,
    assistance_required: false,
    status: 'Resolved',
    verification_status: 'Verified',
    reporter_name: 'Priya Menon',
    is_demo: true,
    official_updates: [
      {
        id: 'upd-6',
        author: 'FloodWatch Response Admin',
        message: 'Water pumped out from affected cross-street; residents advised to inspect electrical panels.',
        created_at: '2026-11-30T21:10:00Z',
      },
    ],
    created_at: '2026-11-30T17:45:00Z',
    updated_at: '2026-11-30T21:10:00Z',
  },
];

const INITIAL_ALERTS: FloodAlert[] = [
  {
    id: 'ALT-2026-01',
    title: 'Critical Waterlogging Advisory – Silk Board & ORR Corridor',
    affected_area: 'Silk Board, HSR Layout Sector 6, Bellandur',
    severity: 'Critical',
    category: 'Critical Flood Alert',
    description:
      'Multiple verified community reports indicate severe underpass flooding and stalled vehicles along the Outer Ring Road corridor. Avoid non-essential travel through this zone.',
    safety_instructions: [
      'Do not attempt to drive or walk through submerged underpasses.',
      'Use elevated flyovers or delay travel until water levels recede.',
      'Keep emergency contacts and charged power banks accessible.',
    ],
    created_at: '2026-12-02T16:45:00Z',
    expires_at: '2026-12-03T06:00:00Z',
    is_active: true,
    is_demo: true,
  },
  {
    id: 'ALT-2026-02',
    title: 'High-Risk Zone Watch – Hebbal & North Bengaluru Arterial Roads',
    affected_area: 'Hebbal Flyover, Nagawara, Manyata Corridor',
    severity: 'High',
    category: 'High-Risk Warning',
    description:
      'Rapid surface runoff reported near Hebbal down-ramp. Low-lying service lanes are experiencing knee-deep waterlogging.',
    safety_instructions: [
      'Stay clear of open storm drains and roadside electric poles.',
      'Reroute airport commutes via alternative northern corridors.',
    ],
    created_at: '2026-12-02T12:30:00Z',
    expires_at: '2026-12-03T02:00:00Z',
    is_active: true,
    is_demo: true,
  },
  {
    id: 'ALT-2026-03',
    title: 'Demonstration Weather Safety Notice – Heavy Monsoon Showers',
    affected_area: 'Central & South-East Bengaluru',
    severity: 'Moderate',
    category: 'Weather Safety',
    description:
      'Sample demonstration notice: Heavy rainfall cells can trigger localized urban flooding within 30 minutes in low-lying neighborhoods.',
    safety_instructions: [
      'Clear leaves and debris from household balcony and courtyard drains.',
      'Move vehicles parked in basement garages to higher ground if water rises.',
    ],
    created_at: '2026-12-02T10:00:00Z',
    expires_at: '2026-12-03T10:00:00Z',
    is_active: true,
    is_demo: true,
  },
  {
    id: 'ALT-2026-04',
    title: 'Incident Resolved – Whitefield ITPL Main Road Cleared',
    affected_area: 'Whitefield ITPL Main Road',
    severity: 'Low',
    category: 'Resolved Announcement',
    description:
      'Previously reported surface waterlogging near ITPL Main Gate has subsided and normal two-way traffic has resumed.',
    safety_instructions: ['Drive cautiously as residual silt may make road surfaces slippery.'],
    created_at: '2026-12-01T19:15:00Z',
    expires_at: '2026-12-02T19:15:00Z',
    is_active: false,
    is_demo: true,
  },
];

const INITIAL_CONFIRMATIONS: ReportConfirmation[] = [
  { id: 'cnf-1', report_id: 'FW-2026-1042', user_id: 'usr-citizen-2', created_at: '2026-12-02T16:25:00Z' },
  { id: 'cnf-2', report_id: 'FW-2026-1042', user_id: 'usr-admin-1', created_at: '2026-12-02T16:30:00Z' },
  { id: 'cnf-3', report_id: 'FW-2026-1041', user_id: 'usr-citizen-1', created_at: '2026-12-02T14:50:00Z' },
];

const INITIAL_VOLUNTEERS: VolunteerApplication[] = [
  {
    id: 'vol-1',
    full_name: 'Karthik Reddy',
    email: 'karthik.v@floodwatch.demo',
    city: 'Bengaluru',
    interest: 'Field Verification & Mapping',
    availability: 'Weekends & Evenings',
    created_at: '2026-11-12T10:00:00Z',
  },
  {
    id: 'vol-2',
    full_name: 'Ananya Deshmukh',
    email: 'ananya.d@floodwatch.demo',
    city: 'Bengaluru',
    interest: 'Community Safety Outreach',
    availability: 'Flexible / On-Call',
    created_at: '2026-11-19T14:30:00Z',
  },
  {
    id: 'vol-3',
    full_name: 'Rohan Kulkarni',
    email: 'rohan.k@floodwatch.demo',
    city: 'Bengaluru',
    interest: 'Drainage Monitoring & Alerts',
    availability: 'Weekday Mornings',
    created_at: '2026-11-25T09:15:00Z',
  },
];

// ============================================================================
// 4. SUPABASE SCHEMA REFERENCE (For Admin Dashboard & Setup)
// ============================================================================

const SUPABASE_SQL_SCHEMA = `-- FloodWatch PostgreSQL Schema & Row Level Security (Supabase)
-- 1. profiles
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null,
  email text not null,
  role text default 'citizen' check (role in ('citizen', 'admin')),
  created_at timestamptz default now()
);

-- 2. flood_reports
create table if not exists public.flood_reports (
  id text primary key,
  user_id uuid references public.profiles(id),
  title text not null,
  flood_type text not null,
  severity text not null check (severity in ('Low', 'Moderate', 'High', 'Critical')),
  description text not null,
  location_name text not null,
  latitude double precision not null,
  longitude double precision not null,
  image_urls text[] default '{}',
  road_blocked boolean default false,
  homes_affected boolean default false,
  people_stranded boolean default false,
  assistance_required boolean default false,
  status text default 'Active' check (status in ('Active', 'Investigating', 'Resolved')),
  verification_status text default 'Unverified' check (verification_status in ('Unverified', 'Verified', 'Rejected')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 3. report_confirmations
create table if not exists public.report_confirmations (
  id uuid default gen_random_uuid() primary key,
  report_id text references public.flood_reports(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(report_id, user_id)
);

-- 4. alerts
create table if not exists public.alerts (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text not null,
  affected_area text not null,
  severity text not null,
  created_at timestamptz default now(),
  expires_at timestamptz,
  is_active boolean default true
);

-- 5. notifications
create table if not exists public.notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  alert_id uuid references public.alerts(id) on delete cascade,
  message text not null,
  is_read boolean default false,
  created_at timestamptz default now()
);

-- 6. volunteer_applications
create table if not exists public.volunteer_applications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id),
  full_name text not null,
  email text not null,
  city text not null,
  interest text not null,
  availability text not null,
  created_at timestamptz default now()
);

-- 7. contact_messages
create table if not exists public.contact_messages (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz default now()
);

-- Enable Row Level Security (RLS)
alter table public.flood_reports enable row level security;
create policy "Public can view non-rejected reports"
  on public.flood_reports for select using (verification_status <> 'Rejected');
create policy "Authenticated users can submit reports"
  on public.flood_reports for insert with check (auth.uid() = user_id);
create policy "Users can update own reports"
  on public.flood_reports for update using (auth.uid() = user_id);`;

// ============================================================================
// 5. UTILITY HELPERS & BADGE STYLES
// ============================================================================

const SEVERITY_COLORS: Record<SeverityLevel, { hex: string; bg: string; text: string; border: string }> = {
  Low: { hex: '#2A9D8F', bg: 'bg-[#2A9D8F]/10', text: 'text-[#2A9D8F]', border: 'border-[#2A9D8F]/30' },
  Moderate: { hex: '#EAB308', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-300' },
  High: { hex: '#F4A261', bg: 'bg-[#F4A261]/15', text: 'text-[#C86D26]', border: 'border-[#F4A261]/40' },
  Critical: { hex: '#E63946', bg: 'bg-[#E63946]/10', text: 'text-[#E63946]', border: 'border-[#E63946]/30' },
};

const formatDateTime = (iso: string) => {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
};

const SeverityBadge: React.FC<{ severity: SeverityLevel; size?: 'sm' | 'md' }> = ({ severity, size = 'sm' }) => {
  const s = SEVERITY_COLORS[severity];
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold rounded-full border ${s.bg} ${s.text} ${s.border} ${
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm'
      }`}
    >
      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.hex }} />
      {severity}
    </span>
  );
};

const VerificationBadge: React.FC<{ status: VerificationStatus }> = ({ status }) => {
  if (status === 'Verified') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
        <ShieldCheck className="w-3.5 h-3.5" /> Verified
      </span>
    );
  }
  if (status === 'Rejected') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-rose-50 text-rose-700 border border-rose-200">
        <X className="w-3.5 h-3.5" /> Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full bg-slate-100 text-slate-600 border border-slate-200">
      <Clock className="w-3.5 h-3.5" /> Unverified
    </span>
  );
};

const IncidentStatusBadge: React.FC<{ status: IncidentStatus }> = ({ status }) => {
  const styles: Record<IncidentStatus, string> = {
    Active: 'bg-red-50 text-red-700 border-red-200',
    Investigating: 'bg-sky-50 text-sky-700 border-sky-200',
    Resolved: 'bg-teal-50 text-teal-700 border-teal-200',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${styles[status]}`}>
      <Activity className="w-3 h-3" /> {status}
    </span>
  );
};

const SourceBadge: React.FC<{ isDemo?: boolean }> = ({ isDemo }) =>
  isDemo ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
      Demo Data
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-md bg-cyan-50 text-cyan-800 border border-cyan-200">
      Community Report
    </span>
  );

// ============================================================================
// 6. GLOBAL APPLICATION CONTEXT (State + LocalStorage / Supabase-Ready Layer)
// ============================================================================

interface AppContextType {
  route: string;
  navigate: (path: string) => void;
  currentUser: Profile | null;
  users: Profile[];
  reports: FloodReport[];
  confirmations: ReportConfirmation[];
  alerts: FloodAlert[];
  volunteers: VolunteerApplication[];
  contactMessages: ContactMessage[];
  toasts: ToastMessage[];
  supabaseConfigured: boolean;
  addToast: (type: ToastMessage['type'], message: string) => void;
  removeToast: (id: string) => void;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  demoLogin: (role: UserRole) => void;
  signup: (fullName: string, email: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  updateProfile: (updates: Partial<Profile>) => void;
  submitReport: (data: Omit<FloodReport, 'id' | 'created_at' | 'updated_at' | 'status' | 'verification_status'>) => FloodReport;
  updateReport: (id: string, updates: Partial<FloodReport>) => void;
  deleteReport: (id: string) => void;
  addOfficialUpdate: (reportId: string, message: string) => void;
  toggleConfirmation: (reportId: string) => void;
  createAlert: (alert: Omit<FloodAlert, 'id' | 'created_at'>) => void;
  toggleAlertActive: (id: string) => void;
  deleteAlert: (id: string) => void;
  toggleUserRole: (userId: string) => void;
  submitVolunteer: (app: Omit<VolunteerApplication, 'id' | 'created_at'>) => void;
  submitContact: (msg: Omit<ContactMessage, 'id' | 'created_at'>) => void;
}

const AppContext = createContext<AppContextType | null>(null);

const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
};

const STORAGE_KEYS = {
  users: 'fw_users_v1',
  currentUser: 'fw_current_user_v1',
  reports: 'fw_reports_v1',
  confirmations: 'fw_confirmations_v1',
  alerts: 'fw_alerts_v1',
  volunteers: 'fw_volunteers_v1',
  contacts: 'fw_contacts_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const getInitialRoute = () => {
    const hash = window.location.hash.replace(/^#/, '');
    return hash || '/';
  };

  const [route, setRoute] = useState<string>(getInitialRoute);
  const [users, setUsers] = useState<Profile[]>(() => loadFromStorage(STORAGE_KEYS.users, INITIAL_USERS));
  const [currentUser, setCurrentUser] = useState<Profile | null>(() => loadFromStorage(STORAGE_KEYS.currentUser, null));
  const [reports, setReports] = useState<FloodReport[]>(() => loadFromStorage(STORAGE_KEYS.reports, INITIAL_REPORTS));
  const [confirmations, setConfirmations] = useState<ReportConfirmation[]>(() =>
    loadFromStorage(STORAGE_KEYS.confirmations, INITIAL_CONFIRMATIONS)
  );
  const [alerts, setAlerts] = useState<FloodAlert[]>(() => loadFromStorage(STORAGE_KEYS.alerts, INITIAL_ALERTS));
  const [volunteers, setVolunteers] = useState<VolunteerApplication[]>(() =>
    loadFromStorage(STORAGE_KEYS.volunteers, INITIAL_VOLUNTEERS)
  );
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>(() =>
    loadFromStorage(STORAGE_KEYS.contacts, [])
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Check optional Supabase env vars safely
  const supabaseConfigured = Boolean(
    typeof window !== 'undefined' &&
      (window as any).__SUPABASE_URL__ &&
      (window as any).__SUPABASE_ANON_KEY__
  );

  // Sync route with window.location.hash
  useEffect(() => {
    const onHashChange = () => {
      const next = window.location.hash.replace(/^#/, '') || '/';
      setRoute(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (path: string) => {
    window.location.hash = path;
    setRoute(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Persist to localStorage
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users)); } catch {}
  }, [users]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(currentUser)); } catch {}
  }, [currentUser]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.reports, JSON.stringify(reports)); } catch {}
  }, [reports]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.confirmations, JSON.stringify(confirmations)); } catch {}
  }, [confirmations]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.alerts, JSON.stringify(alerts)); } catch {}
  }, [alerts]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.volunteers, JSON.stringify(volunteers)); } catch {}
  }, [volunteers]);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEYS.contacts, JSON.stringify(contactMessages)); } catch {}
  }, [contactMessages]);

  const addToast = (type: ToastMessage['type'], message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  const login = (email: string, password: string) => {
    if (!email.trim() || password.length < 4) {
      return { ok: false, error: 'Please enter a valid email and password (min 4 characters).' };
    }
    const found = users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!found) {
      return { ok: false, error: 'Account not found. Try Demo Login or create a new account.' };
    }
    setCurrentUser(found);
    addToast('success', `Welcome back, ${found.full_name}!`);
    return { ok: true };
  };

  const demoLogin = (role: UserRole) => {
    const target = users.find((u) => u.role === role) || INITIAL_USERS[role === 'admin' ? 1 : 0];
    setCurrentUser(target);
    addToast('success', `Signed in as Demo ${role === 'admin' ? 'Administrator' : 'Citizen'}: ${target.full_name}`);
  };

  const signup = (fullName: string, email: string, password: string) => {
    if (!fullName.trim() || !email.includes('@') || password.length < 6) {
      return { ok: false, error: 'Please provide your name, a valid email, and a password of at least 6 characters.' };
    }
    if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const newUser: Profile = {
      id: `usr-${Date.now()}`,
      full_name: fullName.trim(),
      email: email.trim().toLowerCase(),
      role: 'citizen',
      created_at: new Date().toISOString(),
      notification_prefs: {
        email_alerts: true,
        in_app_alerts: true,
        subscribed_areas: [],
      },
    };
    setUsers((prev) => [...prev, newUser]);
    setCurrentUser(newUser);
    addToast('success', 'Account created! Welcome to FloodWatch.');
    return { ok: true };
  };

  const logout = () => {
    setCurrentUser(null);
    addToast('info', 'You have been signed out.');
    navigate('/');
  };

  const updateProfile = (updates: Partial<Profile>) => {
    if (!currentUser) return;
    const updated = { ...currentUser, ...updates };
    setCurrentUser(updated);
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    addToast('success', 'Profile & preferences updated.');
  };

  const submitReport = (
    data: Omit<FloodReport, 'id' | 'created_at' | 'updated_at' | 'status' | 'verification_status'>
  ): FloodReport => {
    const num = 1043 + reports.length;
    const now = new Date().toISOString();
    const newReport: FloodReport = {
      ...data,
      id: `FW-2026-${num}`,
      status: 'Active',
      verification_status: 'Unverified',
      is_demo: false,
      official_updates: [],
      created_at: now,
      updated_at: now,
    };
    setReports((prev) => [newReport, ...prev]);
    addToast('success', `Flood report ${newReport.id} submitted and added to the Live Map.`);
    return newReport;
  };

  const updateReport = (id: string, updates: Partial<FloodReport>) => {
    setReports((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...updates, updated_at: new Date().toISOString() } : r))
    );
    addToast('success', `Report ${id} updated.`);
  };

  const deleteReport = (id: string) => {
    setReports((prev) => prev.filter((r) => r.id !== id));
    addToast('info', `Report ${id} deleted.`);
  };

  const addOfficialUpdate = (reportId: string, message: string) => {
    const update: OfficialUpdate = {
      id: `upd-${Date.now()}`,
      author: currentUser?.full_name || 'FloodWatch Admin',
      message,
      created_at: new Date().toISOString(),
    };
    setReports((prev) =>
      prev.map((r) =>
        r.id === reportId
          ? { ...r, official_updates: [...(r.official_updates || []), update], updated_at: new Date().toISOString() }
          : r
      )
    );
    addToast('success', `Official update posted to ${reportId}.`);
  };

  const toggleConfirmation = (reportId: string) => {
    if (!currentUser) {
      addToast('warning', 'Please sign in to confirm this flood incident.');
      navigate('/login');
      return;
    }
    const existing = confirmations.find((c) => c.report_id === reportId && c.user_id === currentUser.id);
    if (existing) {
      setConfirmations((prev) => prev.filter((c) => c.id !== existing.id));
      addToast('info', 'Confirmation removed.');
    } else {
      setConfirmations((prev) => [
        ...prev,
        { id: `cnf-${Date.now()}`, report_id: reportId, user_id: currentUser.id, created_at: new Date().toISOString() },
      ]);
      addToast('success', 'Thank you! Your confirmation helps validate this incident.');
    }
  };

  const createAlert = (alertData: Omit<FloodAlert, 'id' | 'created_at'>) => {
    const next: FloodAlert = {
      ...alertData,
      id: `ALT-2026-${String(alerts.length + 1).padStart(2, '0')}`,
      created_at: new Date().toISOString(),
    };
    setAlerts((prev) => [next, ...prev]);
    addToast('success', `Alert "${next.title}" published.`);
  };

  const toggleAlertActive = (id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, is_active: !a.is_active } : a)));
    addToast('info', 'Alert status updated.');
  };

  const deleteAlert = (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    addToast('info', 'Alert removed.');
  };

  const toggleUserRole = (userId: string) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: u.role === 'admin' ? 'citizen' : 'admin' } : u))
    );
    addToast('success', 'User role updated.');
  };

  const submitVolunteer = (app: Omit<VolunteerApplication, 'id' | 'created_at'>) => {
    const next: VolunteerApplication = {
      ...app,
      id: `vol-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    setVolunteers((prev) => [next, ...prev]);
    addToast('success', 'Volunteer application received! Thank you for supporting your community.');
  };

  const submitContact = (msg: Omit<ContactMessage, 'id' | 'created_at'>) => {
    const next: ContactMessage = {
      ...msg,
      id: `msg-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    setContactMessages((prev) => [next, ...prev]);
    addToast('success', 'Your message has been sent to the FloodWatch project team.');
  };

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        currentUser,
        users,
        reports,
        confirmations,
        alerts,
        volunteers,
        contactMessages,
        toasts,
        supabaseConfigured,
        addToast,
        removeToast,
        login,
        demoLogin,
        signup,
        logout,
        updateProfile,
        submitReport,
        updateReport,
        deleteReport,
        addOfficialUpdate,
        toggleConfirmation,
        createAlert,
        toggleAlertActive,
        deleteAlert,
        toggleUserRole,
        submitVolunteer,
        submitContact,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

// ============================================================================
// 7. LEAFLET + OPENSTREETMAP DYNAMIC LOADER & REUSABLE <FloodMap /> COMPONENT
// ============================================================================

let leafletLoadPromise: Promise<any> | null = null;

function loadLeaflet(): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if ((window as any).L) return Promise.resolve((window as any).L);
  if (leafletLoadPromise) return leafletLoadPromise;

  leafletLoadPromise = new Promise((resolve, reject) => {
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => {
      if ((window as any).L) resolve((window as any).L);
      else reject(new Error('Leaflet failed to initialize'));
    };
    script.onerror = () => reject(new Error('Failed to load Leaflet script'));
    document.body.appendChild(script);
  });

  return leafletLoadPromise;
}

interface FloodMapProps {
  reports?: FloodReport[];
  center?: [number, number];
  zoom?: number;
  heightClass?: string;
  selectedReportId?: string | null;
  onSelectReport?: (report: FloodReport) => void;
  pickLocationMode?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickLocation?: (lat: number, lng: number) => void;
}

const FloodMap: React.FC<FloodMapProps> = ({
  reports = [],
  center = [12.955, 77.635],
  zoom = 11,
  heightClass = 'h-[420px]',
  selectedReportId = null,
  onSelectReport,
  pickLocationMode = false,
  pickedCoords = null,
  onPickLocation,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const pickMarkerRef = useRef<any>(null);
  const [mapStatus, setMapStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const { navigate } = useApp();

  // Initialize Leaflet map
  useEffect(() => {
    let isMounted = true;
    loadLeaflet()
      .then((L) => {
        if (!isMounted || !containerRef.current) return;
        if (mapRef.current) {
          mapRef.current.remove();
          mapRef.current = null;
        }

        const map = L.map(containerRef.current, {
          center,
          zoom,
          scrollWheelZoom: true,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map);

        markersLayerRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;

        if (pickLocationMode && onPickLocation) {
          map.on('click', (e: any) => {
            onPickLocation(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
          });
        }

        setMapStatus('ready');
        setTimeout(() => map.invalidateSize(), 200);
      })
      .catch(() => {
        if (isMounted) setMapStatus('error');
      });

    return () => {
      isMounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  // Update center when prop changes significantly
  useEffect(() => {
    if (mapRef.current && center) {
      mapRef.current.setView(center, zoom, { animate: true });
    }
  }, [center[0], center[1], zoom]);

  // Render report markers
  useEffect(() => {
    const L = (window as any).L;
    if (!L || !mapRef.current || !markersLayerRef.current || pickLocationMode) return;

    markersLayerRef.current.clearLayers();

    reports.forEach((r) => {
      const color = SEVERITY_COLORS[r.severity].hex;
      const isSelected = selectedReportId === r.id;

      const icon = L.divIcon({
        className: 'fw-custom-marker',
        html: `<div style="
          width:${isSelected ? '26px' : '20px'};
          height:${isSelected ? '26px' : '20px'};
          background:${color};
          border:3px solid #ffffff;
          border-radius:50%;
          box-shadow:0 3px 10px rgba(16,42,67,0.45);
          transform:translate(-50%,-50%);
        "></div>`,
        iconSize: [24, 24],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([r.latitude, r.longitude], { icon });

      const thumb = r.image_urls[0] || DEMO_IMAGES.silkBoard;
      const popupHtml = `
        <div style="width:240px;font-family:Inter,sans-serif;color:#243B53;">
          <img src="${thumb}" alt="${r.title}" style="width:100%;height:96px;object-fit:cover;border-radius:8px;margin-bottom:8px;" />
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span style="font-size:11px;font-weight:700;color:#168AAD;">${r.id}</span>
            <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:${color}22;color:${color};">${r.severity}</span>
          </div>
          <div style="font-weight:700;font-size:13px;line-height:1.3;margin-bottom:4px;color:#102A43;">${r.title}</div>
          <div style="font-size:11px;color:#486581;margin-bottom:4px;">📍 ${r.location_name}</div>
          <div style="font-size:11px;color:#627D98;margin-bottom:8px;">🕒 ${formatDateTime(r.created_at)} • ${r.status} • ${r.verification_status}</div>
          <button data-report-id="${r.id}" class="fw-popup-btn" style="
            width:100%;padding:6px 10px;background:#102A43;color:#fff;border:none;border-radius:8px;
            font-size:12px;font-weight:600;cursor:pointer;
          ">View Full Details →</button>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        if (onSelectReport) onSelectReport(r);
      });
      marker.on('popupopen', () => {
        setTimeout(() => {
          const btn = document.querySelector(`.fw-popup-btn[data-report-id="${r.id}"]`);
          if (btn) {
            btn.addEventListener('click', () => navigate(`/reports/${r.id}`));
          }
        }, 50);
      });

      marker.addTo(markersLayerRef.current);
      if (isSelected) {
        marker.openPopup();
      }
    });
  }, [reports, selectedReportId, mapStatus, pickLocationMode]);

  // Render picked location marker
  useEffect(() => {
    const L = (window as any).L;
    if (!L || !mapRef.current || !pickLocationMode || !pickedCoords) return;

    if (pickMarkerRef.current) {
      pickMarkerRef.current.remove();
    }
    const icon = L.divIcon({
      className: 'fw-pick-marker',
      html: `<div style="width:24px;height:24px;background:#168AAD;border:3px solid #fff;border-radius:50%;box-shadow:0 3px 12px rgba(22,138,173,0.6);transform:translate(-50%,-50%);"></div>`,
      iconSize: [24, 24],
      iconAnchor: [0, 0],
    });
    pickMarkerRef.current = L.marker([pickedCoords.lat, pickedCoords.lng], { icon }).addTo(mapRef.current);
    mapRef.current.setView([pickedCoords.lat, pickedCoords.lng], Math.max(mapRef.current.getZoom(), 13), {
      animate: true,
    });
  }, [pickedCoords?.lat, pickedCoords?.lng, pickLocationMode, mapStatus]);

  return (
    <div className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-slate-200 bg-[#E6F2F8]`}>
      <div ref={containerRef} className="w-full h-full z-0" />
      {mapStatus === 'loading' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#F4F9FC]/90 z-10 text-[#102A43]">
          <Compass className="w-8 h-8 animate-spin text-[#168AAD] mb-2" />
          <p className="text-sm font-medium">Loading OpenStreetMap tiles...</p>
        </div>
      )}
      {mapStatus === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#F4F9FC] z-10">
          <MapIcon className="w-10 h-10 text-[#168AAD] mb-2" />
          <p className="font-semibold text-[#102A43]">Interactive Map Tiles Unavailable Offline</p>
          <p className="text-xs text-slate-600 mt-1 max-w-md">
            OpenStreetMap tiles require an active internet connection. You can still browse all {reports.length} flood
            incidents in List View or enter coordinates manually.
          </p>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 8. SHARED LAYOUT COMPONENTS (Navbar, Footer, Toast Container)
// ============================================================================

const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useApp();
  if (toasts.length === 0) return null;
  const styles: Record<ToastMessage['type'], string> = {
    success: 'bg-[#102A43] text-white border-l-4 border-[#2A9D8F]',
    error: 'bg-[#102A43] text-white border-l-4 border-[#E63946]',
    warning: 'bg-[#102A43] text-white border-l-4 border-[#F4A261]',
    info: 'bg-[#102A43] text-white border-l-4 border-[#22B8CF]',
  };
  return (
    <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl shadow-xl text-sm font-medium ${styles[t.type]}`}
        >
          <span>{t.message}</span>
          <button onClick={() => removeToast(t.id)} className="text-slate-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

const Navbar: React.FC = () => {
  const { route, navigate, currentUser, logout, alerts } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeAlertsCount = alerts.filter((a) => a.is_active).length;

  const navLinks = [
    { label: 'Home', path: '/' },
    { label: 'Live Map', path: '/map' },
    { label: 'Reports', path: '/reports' },
    { label: 'Alerts', path: '/alerts', badge: activeAlertsCount },
    { label: 'Safety', path: '/safety' },
    { label: 'Community', path: '/community' },
    { label: 'About', path: '/about' },
    { label: 'Contact', path: '/contact' },
  ];

  const isActive = (path: string) => (path === '/' ? route === '/' : route.startsWith(path));

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm">
      {/* Subtle Emergency Disclaimer Strip */}
      <div className="bg-[#102A43] text-slate-200 text-[11px] sm:text-xs py-1.5 px-4 text-center">
        <span className="inline-flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#22B8CF] shrink-0" />
          <span>
            <strong>FloodWatch</strong> is a community reporting platform and is <strong>not</strong> a replacement for
            official emergency services. In life-threatening emergencies, dial your local emergency number immediately.
          </span>
        </span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Brand Logo */}
          <button onClick={() => navigate('/')} className="flex items-center gap-2.5 text-left group shrink-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#102A43] via-[#168AAD] to-[#22B8CF] flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
              <Droplets className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-lg font-extrabold tracking-tight text-[#102A43] leading-none font-['Poppins']">
                Flood<span className="text-[#168AAD]">Watch</span>
              </div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 mt-0.5">
                Report. Alert. Protect.
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden xl:flex items-center gap-1">
            {navLinks.map((link) => (
              <button
                key={link.path}
                onClick={() => navigate(link.path)}
                className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                  isActive(link.path)
                    ? 'bg-[#168AAD]/10 text-[#168AAD] font-semibold'
                    : 'text-[#243B53] hover:bg-slate-100'
                }`}
              >
                {link.label}
                {link.badge ? (
                  <span className="px-1.5 py-0.2 bg-[#E63946] text-white text-[10px] font-bold rounded-full">
                    {link.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => navigate('/report')}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-[#E63946] hover:bg-[#D62839] text-white text-xs sm:text-sm font-semibold shadow-sm hover:shadow transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Report a Flood</span>
            </button>

            {currentUser ? (
              <div className="hidden md:flex items-center gap-2">
                <button
                  onClick={() => navigate('/dashboard')}
                  className={`px-3 py-2 rounded-xl text-sm font-medium border transition-colors flex items-center gap-1.5 ${
                    isActive('/dashboard')
                      ? 'bg-[#102A43] text-white border-[#102A43]'
                      : 'bg-slate-50 text-[#102A43] border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <User className="w-4 h-4" />
                  <span className="max-w-[100px] truncate">{currentUser.full_name.split(' ')[0]}</span>
                </button>
                {currentUser.role === 'admin' && (
                  <button
                    onClick={() => navigate('/admin')}
                    className={`px-3 py-2 rounded-xl text-sm font-semibold border transition-colors flex items-center gap-1.5 ${
                      isActive('/admin')
                        ? 'bg-[#168AAD] text-white border-[#168AAD]'
                        : 'bg-[#168AAD]/10 text-[#168AAD] border-[#168AAD]/30 hover:bg-[#168AAD]/20'
                    }`}
                  >
                    <Shield className="w-4 h-4" />
                    Admin
                  </button>
                )}
                <button
                  onClick={logout}
                  title="Sign Out"
                  className="p-2 rounded-xl text-slate-500 hover:text-[#E63946] hover:bg-red-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="hidden md:flex items-center gap-2">
                <button
                  onClick={() => navigate('/login')}
                  className="px-3.5 py-2 rounded-xl text-sm font-semibold text-[#102A43] hover:bg-slate-100 transition-colors"
                >
                  Log In
                </button>
                <button
                  onClick={() => navigate('/signup')}
                  className="px-3.5 py-2 rounded-xl text-sm font-semibold bg-[#102A43] hover:bg-[#1D3557] text-white transition-colors"
                >
                  Sign Up
                </button>
              </div>
            )}

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="xl:hidden p-2 rounded-xl text-[#102A43] hover:bg-slate-100"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="xl:hidden bg-white border-t border-slate-200 px-4 pt-3 pb-5 space-y-2 shadow-lg">
          <div className="grid grid-cols-2 gap-1.5">
            {navLinks.map((link) => (
              <button
                key={link.path}
                onClick={() => {
                  navigate(link.path);
                  setMobileOpen(false);
                }}
                className={`px-3 py-2.5 rounded-xl text-left text-sm font-medium flex items-center justify-between ${
                  isActive(link.path) ? 'bg-[#168AAD]/10 text-[#168AAD] font-semibold' : 'text-[#243B53] hover:bg-slate-50'
                }`}
              >
                <span>{link.label}</span>
                {link.badge ? (
                  <span className="px-1.5 py-0.5 bg-[#E63946] text-white text-[10px] font-bold rounded-full">
                    {link.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
          <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-2">
            {currentUser ? (
              <>
                <button
                  onClick={() => {
                    navigate('/dashboard');
                    setMobileOpen(false);
                  }}
                  className="flex-1 px-3 py-2.5 rounded-xl bg-slate-100 text-[#102A43] text-sm font-semibold flex items-center justify-center gap-1.5"
                >
                  <User className="w-4 h-4" /> Dashboard
                </button>
                {currentUser.role === 'admin' && (
                  <button
                    onClick={() => {
                      navigate('/admin');
                      setMobileOpen(false);
                    }}
                    className="flex-1 px-3 py-2.5 rounded-xl bg-[#168AAD] text-white text-sm font-semibold flex items-center justify-center gap-1.5"
                  >
                    <Shield className="w-4 h-4" /> Admin
                  </button>
                )}
                <button
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-red-50 text-[#E63946] text-sm font-semibold"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    navigate('/login');
                    setMobileOpen(false);
                  }}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-[#102A43] text-sm font-semibold"
                >
                  Log In
                </button>
                <button
                  onClick={() => {
                    navigate('/signup');
                    setMobileOpen(false);
                  }}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#102A43] text-white text-sm font-semibold"
                >
                  Sign Up
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

const Footer: React.FC = () => {
  const { navigate } = useApp();
  return (
    <footer className="bg-[#102A43] text-slate-300 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#168AAD] to-[#22B8CF] flex items-center justify-center">
                <Droplets className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="text-lg font-extrabold text-white font-['Poppins']">FloodWatch</div>
                <div className="text-[10px] uppercase tracking-widest text-[#22B8CF] font-semibold">
                  Report. Alert. Protect.
                </div>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              A community-powered flood monitoring and emergency reporting platform connecting citizens, volunteers, and
              responders with real-time situational awareness.
            </p>
          </div>

          {/* Platform Links */}
          <div>
            <h4 className="text-white font-semibold mb-4">Platform</h4>
            <ul className="space-y-2 text-sm">
              {[
                { l: 'Live Flood Map', p: '/map' },
                { l: 'Report a Flood', p: '/report' },
                { l: 'Flood Reports Directory', p: '/reports' },
                { l: 'Alerts & Notifications', p: '/alerts' },
                { l: 'Flood Safety Guide', p: '/safety' },
              ].map((item) => (
                <li key={item.p}>
                  <button onClick={() => navigate(item.p)} className="hover:text-[#22B8CF] transition-colors">
                    {item.l}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Community & Project */}
          <div>
            <h4 className="text-white font-semibold mb-4">Community</h4>
            <ul className="space-y-2 text-sm">
              {[
                { l: 'About FloodWatch', p: '/about' },
                { l: 'Volunteer Network', p: '/community' },
                { l: 'Contact Project Team', p: '/contact' },
                { l: 'Citizen Dashboard', p: '/dashboard' },
                { l: 'Admin Portal', p: '/admin' },
              ].map((item) => (
                <li key={item.p}>
                  <button onClick={() => navigate(item.p)} className="hover:text-[#22B8CF] transition-colors">
                    {item.l}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Disclaimer */}
          <div className="space-y-3">
            <h4 className="text-white font-semibold">Project Information</h4>
            <p className="text-sm text-slate-400 flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#22B8CF]" /> support@floodwatch.community
            </p>
            <p className="text-xs text-slate-400 bg-white/5 p-3 rounded-xl border border-white/10 leading-relaxed">
              <strong>Disclaimer:</strong> FloodWatch is a community-sourced reporting initiative and does not replace
              official government weather agencies or emergency response services.
            </p>
          </div>
        </div>

        <div className="border-t border-white/10 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} FloodWatch Community Platform. All rights reserved.</p>
          <p>Built with React, TypeScript, Tailwind CSS, Leaflet & Supabase Architecture.</p>
        </div>
      </div>
    </footer>
  );
};

// ============================================================================
// 9. PAGE 1: HOME PAGE (/)
// ============================================================================

const HomePage: React.FC = () => {
  const { reports, navigate } = useApp();
  const publicReports = useMemo(() => reports.filter((r) => r.verification_status !== 'Rejected'), [reports]);

  const stats = useMemo(() => {
    const active = publicReports.filter((r) => r.status !== 'Resolved').length;
    const highRisk = publicReports.filter(
      (r) => (r.severity === 'High' || r.severity === 'Critical') && r.status !== 'Resolved'
    ).length;
    const resolved = publicReports.filter((r) => r.status === 'Resolved').length;
    return { total: publicReports.length, active, highRisk, resolved };
  }, [publicReports]);

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#102A43] text-white">
        {/* Custom Flooded Urban Street Background SVG + Blue Overlay */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{ backgroundImage: `url("${DEMO_IMAGES.silkBoard}")` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#102A43] via-[#102A43]/90 to-[#168AAD]/70" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-[#22B8CF] text-xs font-semibold backdrop-blur-sm">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              Community Flood Monitoring & Emergency Alert Network
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight font-['Poppins']">
              Stay Ahead of Floods. <span className="text-[#22B8CF]">Keep Your Community Safe.</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              FloodWatch empowers citizens to report urban waterlogging, blocked drains, and rising floodwaters in real
              time—helping neighbors avoid dangerous routes and supporting faster community response.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <button
                onClick={() => navigate('/report')}
                className="px-6 py-3.5 rounded-xl bg-[#E63946] hover:bg-[#D62839] text-white font-semibold shadow-lg shadow-red-900/30 flex items-center gap-2 transition-all cursor-pointer"
              >
                <PlusCircle className="w-5 h-5" /> Report a Flood
              </button>
              <button
                onClick={() => navigate('/map')}
                className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold backdrop-blur-sm flex items-center gap-2 transition-all cursor-pointer"
              >
                <MapIcon className="w-5 h-5 text-[#22B8CF]" /> Explore Live Flood Map
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* A. Live Situation Overview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Reports', value: stats.total, icon: FileText, color: 'text-[#168AAD]', bg: 'bg-[#168AAD]/10' },
            { label: 'Active Flood Hotspots', value: stats.active, icon: MapPin, color: 'text-[#F4A261]', bg: 'bg-[#F4A261]/15' },
            { label: 'High-Risk Areas', value: stats.highRisk, icon: AlertTriangle, color: 'text-[#E63946]', bg: 'bg-[#E63946]/10' },
            { label: 'Reports Resolved', value: stats.resolved, icon: CheckCircle2, color: 'text-[#2A9D8F]', bg: 'bg-[#2A9D8F]/10' },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-white rounded-2xl p-6 shadow-md border border-slate-100 flex items-center justify-between hover:shadow-lg transition-shadow"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{stat.label}</p>
                <p className="text-3xl font-extrabold text-[#102A43] mt-1 font-['Poppins']">{stat.value}</p>
              </div>
              <div className={`w-12 h-12 rounded-xl ${stat.bg} flex items-center justify-center`}>
                <stat.icon className={`w-6 h-6 ${stat.color}`} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* B. How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-[#168AAD]">Three Simple Steps</span>
          <h2 className="text-3xl font-extrabold text-[#102A43] mt-1 font-['Poppins']">How FloodWatch Works</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              step: '01',
              title: 'Report',
              desc: 'Citizens submit flood reports with photos, GPS coordinates, and severity indicators from a safe location.',
              icon: Upload,
            },
            {
              step: '02',
              title: 'Monitor',
              desc: 'Incidents appear immediately on the interactive Live Flood Map with clear severity and verification badges.',
              icon: MapIcon,
            },
            {
              step: '03',
              title: 'Protect',
              desc: 'Communities receive area-specific safety alerts, confirm active hazards, and steer clear of flooded streets.',
              icon: ShieldCheck,
            },
          ].map((item) => (
            <div key={item.step} className="bg-white rounded-2xl p-7 border border-slate-200/80 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center justify-between mb-5">
                <div className="w-12 h-12 rounded-xl bg-[#168AAD]/10 text-[#168AAD] flex items-center justify-center">
                  <item.icon className="w-6 h-6" />
                </div>
                <span className="text-3xl font-black text-slate-200 font-['Poppins']">{item.step}</span>
              </div>
              <h3 className="text-xl font-bold text-[#102A43] mb-2">{item.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* C. Live Flood Updates */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#168AAD]">Recent Activity</span>
            <h2 className="text-3xl font-extrabold text-[#102A43] mt-1 font-['Poppins']">Live Flood Updates</h2>
          </div>
          <button
            onClick={() => navigate('/reports')}
            className="text-sm font-semibold text-[#168AAD] hover:text-[#102A43] inline-flex items-center gap-1"
          >
            View All Reports <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {publicReports.slice(0, 3).map((r) => (
            <div
              key={r.id}
              onClick={() => navigate(`/reports/${r.id}`)}
              className="bg-white rounded-2xl overflow-hidden border border-slate-200/80 shadow-sm hover:shadow-lg transition-all cursor-pointer group flex flex-col"
            >
              <div className="relative h-44 overflow-hidden bg-slate-100">
                <img
                  src={r.image_urls[0] || DEMO_IMAGES.silkBoard}
                  alt={r.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-3 left-3 flex gap-1.5">
                  <SeverityBadge severity={r.severity} />
                  <SourceBadge isDemo={r.is_demo} />
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-bold text-[#168AAD]">{r.id}</span>
                    <VerificationBadge status={r.verification_status} />
                  </div>
                  <h3 className="font-bold text-[#102A43] group-hover:text-[#168AAD] transition-colors line-clamp-2">
                    {r.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#168AAD] shrink-0" /> {r.location_name}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {formatDateTime(r.created_at)}
                  </span>
                  <IncidentStatusBadge status={r.status} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* D. Interactive Flood Map Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-extrabold text-[#102A43] font-['Poppins']">Interactive Flood Map Preview</h2>
              <p className="text-sm text-slate-600 mt-1">
                Click any colored severity marker to inspect reported conditions and verification status.
              </p>
            </div>
            <button
              onClick={() => navigate('/map')}
              className="px-4 py-2.5 rounded-xl bg-[#102A43] hover:bg-[#1D3557] text-white text-sm font-semibold inline-flex items-center gap-2 shrink-0"
            >
              Open Full Map Dashboard <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <FloodMap reports={publicReports} heightClass="h-[380px]" />
          <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
            <span className="font-semibold text-[#102A43]">Severity Legend:</span>
            {(['Low', 'Moderate', 'High', 'Critical'] as SeverityLevel[]).map((sev) => (
              <span key={sev} className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: SEVERITY_COLORS[sev].hex }} />
                {sev}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* E. Safety Awareness */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-[#102A43] to-[#163A5F] rounded-3xl p-8 sm:p-10 text-white">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#22B8CF]">Safety First</span>
              <h2 className="text-2xl sm:text-3xl font-extrabold mt-1 font-['Poppins']">Essential Flood Safety Tips</h2>
            </div>
            <button
              onClick={() => navigate('/safety')}
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-sm font-semibold inline-flex items-center gap-2 self-start"
            >
              Full Flood Safety Guide <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: 'Turn Around, Don’t Drown', text: 'Never walk, swim, or drive through moving or standing floodwater.' },
              { title: 'Avoid Electrical Hazards', text: 'Stay far away from fallen power lines, electric poles, and wet substations.' },
              { title: 'Move to Higher Ground', text: 'If water begins entering your home, move immediately to an upper floor.' },
              { title: 'Report Safely Only', text: 'Never enter dangerous flooded zones just to capture a photograph.' },
            ].map((tip) => (
              <div key={tip.title} className="bg-white/10 backdrop-blur-sm rounded-2xl p-5 border border-white/10">
                <ShieldCheck className="w-6 h-6 text-[#22B8CF] mb-3" />
                <h3 className="font-bold text-white mb-1.5">{tip.title}</h3>
                <p className="text-xs text-slate-200 leading-relaxed">{tip.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* F. Call to Action */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="bg-white rounded-3xl p-10 sm:p-12 border border-slate-200 shadow-sm space-y-5">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#102A43] font-['Poppins']">
            Your Report Can Save Lives.
          </h2>
          <p className="text-slate-600 max-w-xl mx-auto">
            Spotted waterlogging, an overflowing storm drain, or a blocked underpass? Share a quick report so your
            neighbors can stay informed and safe.
          </p>
          <button
            onClick={() => navigate('/report')}
            className="px-8 py-4 rounded-xl bg-[#E63946] hover:bg-[#D62839] text-white font-bold shadow-lg inline-flex items-center gap-2 transition-all cursor-pointer"
          >
            <PlusCircle className="w-5 h-5" /> Report Flood Now
          </button>
        </div>
      </section>
    </div>
  );
};

// ============================================================================
// 10. PAGE 2: ABOUT US (/about)
// ============================================================================

const AboutPage: React.FC = () => {
  const { navigate } = useApp();
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
      <div className="max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-widest text-[#168AAD]">About FloodWatch</span>
        <h1 className="text-4xl font-extrabold text-[#102A43] mt-2 font-['Poppins']">
          Empowering Resilient Communities Through Real-Time Flood Intelligence
        </h1>
        <p className="text-slate-600 mt-4 text-lg leading-relaxed">
          FloodWatch was developed to bridge the critical information gap during urban cloudbursts and seasonal floods.
          While official weather bulletins cover broad regions, hyper-local street waterlogging, blocked culverts, and
          submerged underpasses are often noticed first by residents on the ground.
        </p>
      </div>

      {/* Mission & Vision */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[#168AAD]/10 text-[#168AAD] flex items-center justify-center mb-4">
            <Compass className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-[#102A43] mb-3">Our Mission</h2>
          <p className="text-slate-600 leading-relaxed">
            To provide a fast, transparent, and accessible digital platform where citizens can report flood hazards,
            visualize neighborhood risk in real time, and access verified safety guidance.
          </p>
        </div>
        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[#2A9D8F]/10 text-[#2A9D8F] flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-[#102A43] mb-3">Our Vision</h2>
          <p className="text-slate-600 leading-relaxed">
            Flood-resilient cities where community participation, open geospatial mapping, and modern cloud technology
            work hand-in-hand to minimize property loss and protect human lives.
          </p>
        </div>
      </div>

      {/* 5 Core Objectives */}
      <div className="bg-white rounded-3xl p-8 sm:p-10 border border-slate-200 shadow-sm">
        <h2 className="text-2xl font-extrabold text-[#102A43] mb-6 font-['Poppins']">Our 5 Core Objectives</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            'Enable real-time flood reporting with photos & GPS.',
            'Improve public awareness of neighborhood hazards.',
            'Identify recurring high-risk urban hotspots.',
            'Support faster, data-driven emergency responses.',
            'Encourage active citizen & volunteer participation.',
          ].map((obj, idx) => (
            <div key={idx} className="p-5 rounded-2xl bg-[#F4F9FC] border border-slate-200/70">
              <div className="text-2xl font-black text-[#168AAD] mb-2">0{idx + 1}</div>
              <p className="text-sm font-medium text-[#243B53] leading-relaxed">{obj}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Working Together */}
      <div>
        <h2 className="text-2xl font-extrabold text-[#102A43] mb-6 font-['Poppins']">
          How Citizens, Volunteers & Authorities Work Together
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: 'Citizens',
              icon: Users,
              color: 'text-[#168AAD]',
              points: [
                'Submit geo-tagged reports with photos from safe vantage points.',
                'Confirm nearby incidents using "I Can Confirm This".',
                'Follow safety alerts and avoid submerged corridors.',
              ],
            },
            {
              title: 'Volunteers',
              icon: HeartHandshake,
              color: 'text-[#2A9D8F]',
              points: [
                'Assist with on-ground verification of drainage blockages.',
                'Share preparedness checklists with vulnerable neighborhoods.',
                'Coordinate local neighborhood watch groups during monsoons.',
              ],
            },
            {
              title: 'Authorities & Admins',
              icon: Building2,
              color: 'text-[#102A43]',
              points: [
                'Review, verify, or reject incoming reports via Admin Portal.',
                'Post official status updates and dewatering progress.',
                'Publish area-specific alerts and track hotspot resolution.',
              ],
            },
          ].map((col) => (
            <div key={col.title} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <col.icon className={`w-8 h-8 ${col.color}`} />
              <h3 className="text-xl font-bold text-[#102A43]">{col.title}</h3>
              <ul className="space-y-2 text-sm text-slate-600">
                {col.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#2A9D8F] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center">
        <button
          onClick={() => navigate('/community')}
          className="px-6 py-3 rounded-xl bg-[#102A43] hover:bg-[#1D3557] text-white font-semibold inline-flex items-center gap-2"
        >
          Join Our Volunteer Community <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// 11. PAGE 3: REPORT A FLOOD (/report)
// ============================================================================

const ReportFloodPage: React.FC = () => {
  const { currentUser, submitReport, navigate, addToast } = useApp();

  const [title, setTitle] = useState('');
  const [floodType, setFloodType] = useState<FloodType>('Road Waterlogging');
  const [severity, setSeverity] = useState<SeverityLevel>('Moderate');
  const [locationName, setLocationName] = useState('');
  const [latitude, setLatitude] = useState<number>(12.9716);
  const [longitude, setLongitude] = useState<number>(77.5946);
  const [images, setImages] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [roadBlocked, setRoadBlocked] = useState(false);
  const [homesAffected, setHomesAffected] = useState(false);
  const [peopleStranded, setPeopleStranded] = useState(false);
  const [assistanceRequired, setAssistanceRequired] = useState(false);
  const [reporterName, setReporterName] = useState(currentUser?.full_name || '');
  const [reporterContact, setReporterContact] = useState('');

  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedReport, setSubmittedReport] = useState<FloodReport | null>(null);

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      addToast('error', 'Geolocation is not supported by your browser. Please pick on the map.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        setLatitude(lat);
        setLongitude(lng);
        if (!locationName) setLocationName(`Detected Location (${lat}, ${lng})`);
        setLocating(false);
        addToast('success', 'Current GPS location detected!');
      },
      () => {
        setLocating(false);
        addToast('warning', 'Location permission denied or unavailable. Click the map to set coordinates.');
      },
      { timeout: 8000 }
    );
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      if (file.size > 4 * 1024 * 1024) {
        addToast('warning', `${file.name} exceeds 4MB limit.`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImages((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim() || !locationName.trim() || !description.trim()) {
      setError('Please fill in the Report Title, Location, and Description fields.');
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      const created = submitReport({
        user_id: currentUser?.id || 'guest-user',
        title: title.trim(),
        flood_type: floodType,
        severity,
        description: description.trim(),
        location_name: locationName.trim(),
        latitude: Number(latitude) || 12.9716,
        longitude: Number(longitude) || 77.5946,
        image_urls: images.length > 0 ? images : [DEMO_IMAGES.koramangala],
        road_blocked: roadBlocked,
        homes_affected: homesAffected,
        people_stranded: peopleStranded,
        assistance_required: assistanceRequired,
        reporter_name: reporterName.trim() || 'Anonymous Citizen',
        reporter_contact: reporterContact.trim() || undefined,
      });
      setSubmitting(false);
      setSubmittedReport(created);
    }, 450);
  };

  if (submittedReport) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14">
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-md text-center space-y-5">
          <div className="w-16 h-16 rounded-full bg-[#2A9D8F]/15 text-[#2A9D8F] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#102A43] font-['Poppins']">
            Flood Report Submitted Successfully!
          </h1>
          <p className="text-sm text-slate-600">
            Your report is now live on the FloodWatch Map and Directory with status <strong>Unverified</strong> until
            reviewed by moderators or confirmed by neighbors.
          </p>
          <div className="bg-[#F4F9FC] rounded-2xl p-5 text-left space-y-2 border border-slate-200 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Report ID:</span>
              <span className="font-bold text-[#168AAD]">{submittedReport.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Title:</span>
              <span className="font-semibold text-[#102A43]">{submittedReport.title}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Location:</span>
              <span className="text-[#243B53]">{submittedReport.location_name}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Severity:</span>
              <SeverityBadge severity={submittedReport.severity} />
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              onClick={() => navigate(`/reports/${submittedReport.id}`)}
              className="px-5 py-2.5 rounded-xl bg-[#102A43] text-white text-sm font-semibold"
            >
              View Report Details
            </button>
            <button
              onClick={() => navigate('/map')}
              className="px-5 py-2.5 rounded-xl bg-[#168AAD] text-white text-sm font-semibold"
            >
              See on Live Map
            </button>
            <button
              onClick={() => {
                setSubmittedReport(null);
                setTitle('');
                setDescription('');
                setImages([]);
              }}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold"
            >
              Submit Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-[#E63946]">Emergency Reporting</span>
        <h1 className="text-3xl font-extrabold text-[#102A43] mt-1 font-['Poppins']">Report a Flood Incident</h1>
        <p className="text-sm text-slate-600 mt-1">
          Submit accurate location and severity details to alert nearby residents and emergency volunteers.
        </p>
      </div>

      {/* Safety Disclaimer Banner */}
      <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-amber-900">
          <strong>Safety Warning:</strong> Never enter moving floodwater, submerged underpasses, or areas near downed
          power lines just to take photographs. Always report from a safe, elevated location.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
            {error}
          </div>
        )}

        {/* 1. Title & 2. Flood Type */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-sm font-semibold text-[#102A43] mb-1.5">Report Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Knee-deep waterlogging at Main Underpass"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#168AAD] focus:border-[#168AAD] outline-none text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#102A43] mb-1.5">Flood Type *</label>
            <select
              value={floodType}
              onChange={(e) => setFloodType(e.target.value as FloodType)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#168AAD] outline-none text-sm bg-white"
            >
              {[
                'Road Waterlogging',
                'Urban Flooding',
                'River Overflow',
                'Drainage Overflow',
                'Lake Overflow',
                'Heavy Rainfall',
                'Other',
              ].map((ft) => (
                <option key={ft} value={ft}>
                  {ft}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 3. Severity Level */}
        <div>
          <label className="block text-sm font-semibold text-[#102A43] mb-2">Severity Level *</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(['Low', 'Moderate', 'High', 'Critical'] as SeverityLevel[]).map((lvl) => {
              const active = severity === lvl;
              return (
                <button
                  type="button"
                  key={lvl}
                  onClick={() => setSeverity(lvl)}
                  className={`py-3 px-4 rounded-xl border text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                    active
                      ? 'border-[#102A43] bg-[#102A43] text-white shadow-md'
                      : 'border-slate-200 bg-slate-50 text-[#243B53] hover:bg-slate-100'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: SEVERITY_COLORS[lvl].hex }} />
                  {lvl}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Location + Mini Map */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-semibold text-[#102A43]">Location & Coordinates *</label>
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={locating}
              className="px-3.5 py-1.5 rounded-lg bg-[#168AAD]/10 hover:bg-[#168AAD]/20 text-[#168AAD] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Navigation className="w-3.5 h-3.5" />
              {locating ? 'Detecting GPS...' : 'Detect My Current Location'}
            </button>
          </div>

          <input
            type="text"
            required
            value={locationName}
            onChange={(e) => setLocationName(e.target.value)}
            placeholder="Area, landmark, or street name (e.g., HSR Layout Sector 2, Bengaluru)"
            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#168AAD] outline-none text-sm"
          />

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                value={latitude}
                onChange={(e) => setLatitude(parseFloat(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                value={longitude}
                onChange={(e) => setLongitude(parseFloat(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <p className="text-xs text-slate-500">Click anywhere on the mini-map below to pin the exact flood location:</p>
          <FloodMap
            pickLocationMode
            pickedCoords={{ lat: latitude, lng: longitude }}
            center={[latitude, longitude]}
            zoom={12}
            heightClass="h-[240px]"
            onPickLocation={(lat, lng) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
          />
        </div>

        {/* 5. Upload Photographs */}
        <div className="space-y-3 pt-2 border-t border-slate-100">
          <label className="block text-sm font-semibold text-[#102A43]">Upload Photographs (Optional)</label>
          <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-[#168AAD] rounded-2xl p-6 cursor-pointer bg-[#F4F9FC] transition-colors">
            <Upload className="w-7 h-7 text-[#168AAD] mb-2" />
            <span className="text-sm font-semibold text-[#102A43]">Click to upload flood photos</span>
            <span className="text-xs text-slate-500 mt-0.5">PNG, JPG up to 4MB each • Multiple files allowed</span>
            <input type="file" multiple accept="image/*" onChange={handleImageUpload} className="hidden" />
          </label>
          {images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {images.map((src, i) => (
                <div key={i} className="relative rounded-xl overflow-hidden border border-slate-200 h-24 group">
                  <img src={src} alt="Preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-1.5 right-1.5 p-1 rounded-full bg-red-600 text-white shadow"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 6. Description */}
        <div>
          <label className="block text-sm font-semibold text-[#102A43] mb-1.5">Situation Description *</label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe water depth, traffic impact, drainage conditions, or hazards..."
            className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-[#168AAD] outline-none text-sm"
          />
        </div>

        {/* 7. Additional Information */}
        <div>
          <label className="block text-sm font-semibold text-[#102A43] mb-2">Additional Impact Information</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: 'Is the road blocked?', val: roadBlocked, set: setRoadBlocked },
              { label: 'Is water entering houses/buildings?', val: homesAffected, set: setHomesAffected },
              { label: 'Are people stranded?', val: peopleStranded, set: setPeopleStranded },
              { label: 'Is immediate assistance required?', val: assistanceRequired, set: setAssistanceRequired },
            ].map((item) => (
              <label
                key={item.label}
                className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                  item.val ? 'bg-[#168AAD]/10 border-[#168AAD]' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <input
                  type="checkbox"
                  checked={item.val}
                  onChange={(e) => item.set(e.target.checked)}
                  className="w-4 h-4 accent-[#168AAD]"
                />
                <span className="text-sm font-medium text-[#243B53]">{item.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* 8. Reporter Details */}
        <div className="pt-2 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-semibold text-[#102A43]">Reporter Details (Optional)</label>
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <Lock className="w-3.5 h-3.5" /> Contact info is kept private
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              type="text"
              value={reporterName}
              onChange={(e) => setReporterName(e.target.value)}
              placeholder="Your Name (Optional)"
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              value={reporterContact}
              onChange={(e) => setReporterContact(e.target.value)}
              placeholder="Phone or Email (Private – Admins Only)"
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        {/* 9. Submit */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 rounded-xl bg-[#E63946] hover:bg-[#D62839] disabled:opacity-60 text-white font-bold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          {submitting ? 'Submitting Report...' : 'Submit Flood Report'}
        </button>
      </form>
    </div>
  );
};

// ============================================================================
// 12. PAGE 4: LIVE FLOOD MAP (/map)
// ============================================================================

const LiveMapPage: React.FC = () => {
  const { reports, navigate } = useApp();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'All' | SeverityLevel | 'Active' | 'Resolved'>('All');
  const [viewMode, setViewMode] = useState<'split' | 'list'>('split');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return reports
      .filter((r) => r.verification_status !== 'Rejected')
      .filter((r) => {
        if (filter === 'Active') return r.status !== 'Resolved';
        if (filter === 'Resolved') return r.status === 'Resolved';
        if (filter !== 'All') return r.severity === filter;
        return true;
      })
      .filter(
        (r) =>
          !search.trim() ||
          r.location_name.toLowerCase().includes(search.toLowerCase()) ||
          r.title.toLowerCase().includes(search.toLowerCase())
      );
  }, [reports, filter, search]);

  const selectedReport = filtered.find((r) => r.id === selectedId) || null;
  const mapCenter: [number, number] = selectedReport
    ? [selectedReport.latitude, selectedReport.longitude]
    : [12.955, 77.635];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#102A43] font-['Poppins']">Live Flood Map</h1>
          <p className="text-sm text-slate-600">
            Real-time interactive map of community flood reports powered by OpenStreetMap.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search area or location..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:ring-2 focus:ring-[#168AAD]"
            />
          </div>
          <div className="flex bg-white border border-slate-200 rounded-xl p-1">
            <button
              onClick={() => setViewMode('split')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                viewMode === 'split' ? 'bg-[#102A43] text-white' : 'text-slate-600'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" /> Map
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                viewMode === 'list' ? 'bg-[#102A43] text-white' : 'text-slate-600'
              }`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(['All', 'Critical', 'High', 'Moderate', 'Low', 'Active', 'Resolved'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              filter === f
                ? 'bg-[#168AAD] text-white border-[#168AAD]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {f === 'All' ? `All Reports (${reports.filter((r) => r.verification_status !== 'Rejected').length})` : f}
          </button>
        ))}
      </div>

      {/* Main View */}
      {viewMode === 'split' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            <FloodMap
              reports={filtered}
              center={mapCenter}
              zoom={selectedReport ? 14 : 11}
              heightClass="h-[540px]"
              selectedReportId={selectedId}
              onSelectReport={(r) => setSelectedId(r.id)}
            />
            <div className="bg-white rounded-xl px-4 py-2.5 border border-slate-200 flex flex-wrap items-center gap-4 text-xs">
              <span className="font-bold text-[#102A43]">Marker Legend:</span>
              {(['Low', 'Moderate', 'High', 'Critical'] as SeverityLevel[]).map((sev) => (
                <span key={sev} className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: SEVERITY_COLORS[sev].hex }} />
                  {sev}
                </span>
              ))}
            </div>
          </div>

          {/* Nearby Incidents Sidebar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 h-[590px] flex flex-col">
            <h2 className="font-bold text-[#102A43] text-sm pb-3 border-b border-slate-100">
              Nearby Flood Incidents ({filtered.length})
            </h2>
            <div className="flex-1 overflow-y-auto space-y-3 mt-3 pr-1">
              {filtered.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-sm">No incidents match your current filter.</div>
              ) : (
                filtered.map((r) => (
                  <div
                    key={r.id}
                    onClick={() => setSelectedId(r.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      selectedId === r.id
                        ? 'border-[#168AAD] bg-[#F4F9FC] shadow-sm'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <SeverityBadge severity={r.severity} />
                      <VerificationBadge status={r.verification_status} />
                    </div>
                    <h3 className="font-bold text-sm text-[#102A43] line-clamp-1">{r.title}</h3>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0" /> {r.location_name}
                    </p>
                    <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100">
                      <span className="text-[11px] text-slate-400">{formatDateTime(r.created_at)}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/reports/${r.id}`);
                        }}
                        className="text-xs font-semibold text-[#168AAD] hover:underline"
                      >
                        Details →
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((r) => (
            <div
              key={r.id}
              onClick={() => navigate(`/reports/${r.id}`)}
              className="bg-white rounded-2xl p-5 border border-slate-200 hover:shadow-md cursor-pointer space-y-3"
            >
              <div className="flex items-center justify-between">
                <SeverityBadge severity={r.severity} />
                <IncidentStatusBadge status={r.status} />
              </div>
              <h3 className="font-bold text-[#102A43]">{r.title}</h3>
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#168AAD]" /> {r.location_name}
              </p>
              <p className="text-xs text-slate-600 line-clamp-2">{r.description}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 13. PAGE 5: FLOOD REPORTS DIRECTORY (/reports)
// ============================================================================

const ReportsDirectoryPage: React.FC = () => {
  const { reports, navigate } = useApp();
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [layout, setLayout] = useState<'cards' | 'table'>('cards');
  const [visibleCount, setVisibleCount] = useState(6);

  const filtered = useMemo(() => {
    return reports
      .filter((r) => r.verification_status !== 'Rejected')
      .filter((r) => !search.trim() || r.location_name.toLowerCase().includes(search.toLowerCase()) || r.title.toLowerCase().includes(search.toLowerCase()))
      .filter((r) => severityFilter === 'All' || r.severity === severityFilter)
      .filter((r) => typeFilter === 'All' || r.flood_type === typeFilter)
      .filter((r) => !dateFilter || r.created_at.startsWith(dateFilter))
      .sort((a, b) =>
        sortOrder === 'newest'
          ? new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          : new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
  }, [reports, search, severityFilter, typeFilter, dateFilter, sortOrder]);

  const resetFilters = () => {
    setSearch('');
    setSeverityFilter('All');
    setTypeFilter('All');
    setDateFilter('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#102A43] font-['Poppins']">Flood Reports Directory</h1>
          <p className="text-sm text-slate-600">Browse, search, and filter all community-submitted flood incidents.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-white border border-slate-200 rounded-xl p-1">
            <button
              onClick={() => setLayout('cards')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${layout === 'cards' ? 'bg-[#102A43] text-white' : 'text-slate-600'}`}
            >
              Cards
            </button>
            <button
              onClick={() => setLayout('table')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${layout === 'table' ? 'bg-[#102A43] text-white' : 'text-slate-600'}`}
            >
              Table
            </button>
          </div>
          <button
            onClick={() => navigate('/report')}
            className="px-4 py-2 rounded-xl bg-[#E63946] text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <PlusCircle className="w-4 h-4" /> New Report
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search location or title..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-[#168AAD]"
          />
        </div>
        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="All">All Severities</option>
          {(['Low', 'Moderate', 'High', 'Critical'] as SeverityLevel[]).map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="All">All Flood Types</option>
          {['Road Waterlogging', 'Urban Flooding', 'River Overflow', 'Drainage Overflow', 'Lake Overflow', 'Heavy Rainfall', 'Other'].map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
        />
        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="newest">Sort: Newest First</option>
          <option value="oldest">Sort: Oldest First</option>
        </select>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
          <Filter className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-[#102A43]">No Flood Reports Found</h3>
          <p className="text-sm text-slate-500">Try adjusting your search query or clearing active filters.</p>
          <button onClick={resetFilters} className="px-4 py-2 rounded-xl bg-[#168AAD] text-white text-sm font-semibold">
            Reset Filters
          </button>
        </div>
      ) : layout === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.slice(0, visibleCount).map((r) => (
            <div
              key={r.id}
              onClick={() => navigate(`/reports/${r.id}`)}
              className="bg-white rounded-2xl overflow-hidden border border-slate-200 hover:shadow-lg transition-all cursor-pointer flex flex-col"
            >
              <div className="relative h-44 bg-slate-100">
                <img src={r.image_urls[0] || DEMO_IMAGES.silkBoard} alt={r.title} className="w-full h-full object-cover" />
                <div className="absolute top-3 left-3 flex gap-1.5">
                  <SeverityBadge severity={r.severity} />
                  <SourceBadge isDemo={r.is_demo} />
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-bold text-[#168AAD]">{r.id}</span>
                    <VerificationBadge status={r.verification_status} />
                  </div>
                  <h3 className="font-bold text-[#102A43] line-clamp-2">{r.title}</h3>
                  <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#168AAD]" /> {r.location_name}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">{r.flood_type}</p>
                </div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>{formatDateTime(r.created_at)}</span>
                  <IncidentStatusBadge status={r.status} />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Report ID</th>
                <th className="px-4 py-3">Title & Location</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Verification</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.slice(0, visibleCount).map((r) => (
                <tr
                  key={r.id}
                  onClick={() => navigate(`/reports/${r.id}`)}
                  className="hover:bg-[#F4F9FC] cursor-pointer"
                >
                  <td className="px-4 py-3 font-bold text-[#168AAD] whitespace-nowrap">{r.id}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#102A43]">{r.title}</div>
                    <div className="text-xs text-slate-500">{r.location_name}</div>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{r.flood_type}</td>
                  <td className="px-4 py-3"><SeverityBadge severity={r.severity} /></td>
                  <td className="px-4 py-3"><VerificationBadge status={r.verification_status} /></td>
                  <td className="px-4 py-3"><IncidentStatusBadge status={r.status} /></td>
                  <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{formatDateTime(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {visibleCount < filtered.length && (
        <div className="text-center pt-2">
          <button
            onClick={() => setVisibleCount((c) => c + 6)}
            className="px-6 py-2.5 rounded-xl bg-white border border-slate-300 text-sm font-semibold text-[#102A43] hover:bg-slate-50"
          >
            Load More Reports
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 14. PAGE 6: REPORT DETAILS (/reports/:id)
// ============================================================================

const ReportDetailsPage: React.FC<{ reportId: string }> = ({ reportId }) => {
  const { reports, confirmations, currentUser, toggleConfirmation, navigate, addToast } = useApp();
  const report = reports.find((r) => r.id === reportId);
  const [activePhoto, setActivePhoto] = useState(0);

  if (!report) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-[#F4A261] mx-auto" />
        <h1 className="text-2xl font-bold text-[#102A43]">Report Not Found</h1>
        <p className="text-slate-600 text-sm">The requested report ({reportId}) may have been removed.</p>
        <button onClick={() => navigate('/reports')} className="px-5 py-2.5 rounded-xl bg-[#102A43] text-white text-sm font-semibold">
          Back to Reports Directory
        </button>
      </div>
    );
  }

  const reportConfirmations = confirmations.filter((c) => c.report_id === report.id);
  const userConfirmed = currentUser
    ? reportConfirmations.some((c) => c.user_id === currentUser.id)
    : false;

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    addToast('success', 'Shareable report link copied to clipboard!');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <button onClick={() => navigate('/reports')} className="text-sm font-semibold text-[#168AAD] hover:underline">
        ← Back to Flood Reports
      </button>

      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-lg bg-[#102A43] text-white text-xs font-bold">{report.id}</span>
          <SeverityBadge severity={report.severity} size="md" />
          <VerificationBadge status={report.verification_status} />
          <IncidentStatusBadge status={report.status} />
          <SourceBadge isDemo={report.is_demo} />
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#102A43] font-['Poppins']">{report.title}</h1>

        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
          <span className="flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#168AAD]" /> {report.location_name}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#168AAD]" /> Reported: {formatDateTime(report.created_at)}
          </span>
          <span className="flex items-center gap-1.5">
            <Waves className="w-4 h-4 text-[#168AAD]" /> {report.flood_type}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            onClick={() => toggleConfirmation(report.id)}
            className={`px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              userConfirmed
                ? 'bg-[#2A9D8F] text-white'
                : 'bg-[#168AAD]/10 text-[#168AAD] hover:bg-[#168AAD]/20 border border-[#168AAD]/30'
            }`}
          >
            <ThumbsUp className="w-4 h-4" />
            {userConfirmed ? 'Confirmed by You' : 'I Can Confirm This'} ({reportConfirmations.length})
          </button>
          <button
            onClick={handleShare}
            className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#102A43] text-sm font-semibold flex items-center gap-2 cursor-pointer"
          >
            <Share2 className="w-4 h-4" /> Share Report
          </button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Photo Gallery */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200 space-y-3">
            <div className="rounded-2xl overflow-hidden h-72 sm:h-96 bg-slate-100">
              <img
                src={report.image_urls[activePhoto] || DEMO_IMAGES.silkBoard}
                alt={report.title}
                className="w-full h-full object-cover"
              />
            </div>
            {report.image_urls.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {report.image_urls.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => setActivePhoto(i)}
                    className={`w-20 h-16 rounded-xl overflow-hidden border-2 shrink-0 ${
                      activePhoto === i ? 'border-[#168AAD]' : 'border-transparent opacity-70'
                    }`}
                  >
                    <img src={img} alt="Thumb" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Description & Impact */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 space-y-4">
            <h2 className="text-lg font-bold text-[#102A43]">Incident Description</h2>
            <p className="text-slate-700 leading-relaxed text-sm sm:text-base">{report.description}</p>

            <div className="pt-3 border-t border-slate-100">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Reported Impact Flags</h3>
              <div className="flex flex-wrap gap-2">
                {report.road_blocked && (
                  <span className="px-3 py-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold border border-red-200">
                    Road Blocked
                  </span>
                )}
                {report.homes_affected && (
                  <span className="px-3 py-1 rounded-full bg-orange-50 text-orange-700 text-xs font-semibold border border-orange-200">
                    Water Entering Houses
                  </span>
                )}
                {report.people_stranded && (
                  <span className="px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-semibold border border-rose-200">
                    People Stranded
                  </span>
                )}
                {report.assistance_required && (
                  <span className="px-3 py-1 rounded-full bg-red-600 text-white text-xs font-semibold">
                    Immediate Assistance Required
                  </span>
                )}
                {!report.road_blocked && !report.homes_affected && !report.people_stranded && !report.assistance_required && (
                  <span className="text-xs text-slate-500">No critical impact flags reported.</span>
                )}
              </div>
            </div>
          </div>

          {/* Official Updates Timeline */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 space-y-4">
            <h2 className="text-lg font-bold text-[#102A43]">Updates from Authorities & Administrators</h2>
            {!report.official_updates || report.official_updates.length === 0 ? (
              <p className="text-sm text-slate-500 italic">
                No official updates posted yet. Verification status is currently <strong>{report.verification_status}</strong>.
              </p>
            ) : (
              <div className="space-y-3">
                {report.official_updates.map((u) => (
                  <div key={u.id} className="p-4 rounded-2xl bg-[#F4F9FC] border border-slate-200/80">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-[#102A43] flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-[#168AAD]" /> {u.author}
                      </span>
                      <span className="text-slate-400">{formatDateTime(u.created_at)}</span>
                    </div>
                    <p className="text-sm text-slate-700">{u.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Interactive Location Map */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-5 border border-slate-200 space-y-3">
            <h2 className="text-base font-bold text-[#102A43]">Incident Location</h2>
            <FloodMap
              reports={[report]}
              center={[report.latitude, report.longitude]}
              zoom={14}
              heightClass="h-[280px]"
              selectedReportId={report.id}
            />
            <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl space-y-1">
              <div><strong>Area:</strong> {report.location_name}</div>
              <div><strong>Coordinates:</strong> {report.latitude}, {report.longitude}</div>
              <div><strong>Reported By:</strong> {report.reporter_name || 'Community Member'}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 15. PAGE 7: ALERTS & NOTIFICATIONS (/alerts)
// ============================================================================

const AlertsPage: React.FC = () => {
  const { alerts, currentUser, updateProfile, addToast } = useApp();
  const [filter, setFilter] = useState<'All' | SeverityLevel>('All');
  const [areaInput, setAreaInput] = useState('');
  const [emailEnabled, setEmailEnabled] = useState(currentUser?.notification_prefs?.email_alerts ?? true);
  const [inAppEnabled, setInAppEnabled] = useState(currentUser?.notification_prefs?.in_app_alerts ?? true);
  const [subscribedAreas, setSubscribedAreas] = useState<string[]>(
    currentUser?.notification_prefs?.subscribed_areas || ['Koramangala', 'Bellandur']
  );

  const filteredAlerts = alerts.filter((a) => filter === 'All' || a.severity === filter);

  const handleSubscribeArea = (e: React.FormEvent) => {
    e.preventDefault();
    if (!areaInput.trim()) return;
    const next = Array.from(new Set([...subscribedAreas, areaInput.trim()]));
    setSubscribedAreas(next);
    setAreaInput('');
    if (currentUser) {
      updateProfile({
        notification_prefs: { email_alerts: emailEnabled, in_app_alerts: inAppEnabled, subscribed_areas: next },
      });
    } else {
      addToast('success', `Subscribed to demo alerts for "${areaInput.trim()}".`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-[#102A43] font-['Poppins']">Flood Alerts & Notifications</h1>
        <p className="text-sm text-slate-600 mt-1">Stay updated on high-risk zones, new incidents, and resolved advisories.</p>
      </div>

      {/* Explicit Demo Data Notice */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-indigo-700 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-indigo-900">
          <strong>Demonstration Data Notice:</strong> Alerts labeled <em>Demo Data</em> below are illustrative samples
          for platform demonstration and are <strong>not</strong> live official government weather warnings. Always
          consult your national meteorological department for official warnings.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Alerts List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['All', 'Critical', 'High', 'Moderate', 'Low'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                  filter === s ? 'bg-[#102A43] text-white border-[#102A43]' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {filteredAlerts.map((a) => (
            <div
              key={a.id}
              className="bg-white rounded-2xl p-6 border-l-4 shadow-sm border border-slate-200 space-y-3"
              style={{ borderLeftColor: SEVERITY_COLORS[a.severity].hex }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={a.severity} />
                  <span className="text-xs font-semibold text-slate-500">{a.category}</span>
                  {a.is_demo && <SourceBadge isDemo />}
                </div>
                <span className={`text-xs font-bold ${a.is_active ? 'text-[#E63946]' : 'text-[#2A9D8F]'}`}>
                  {a.is_active ? '● Active' : '✓ Resolved'}
                </span>
              </div>
              <h2 className="text-lg font-bold text-[#102A43]">{a.title}</h2>
              <p className="text-xs text-slate-500 flex flex-wrap gap-4">
                <span>📍 Affected Area: <strong>{a.affected_area}</strong></span>
                <span>🕒 {formatDateTime(a.created_at)}</span>
              </p>
              <p className="text-sm text-slate-700 leading-relaxed">{a.description}</p>
              {a.safety_instructions.length > 0 && (
                <div className="bg-[#F4F9FC] rounded-xl p-3.5 space-y-1.5">
                  <div className="text-xs font-bold text-[#102A43]">Safety Instructions:</div>
                  <ul className="list-disc list-inside text-xs text-slate-600 space-y-1">
                    {a.safety_instructions.map((inst, i) => (
                      <li key={i}>{inst}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Subscription & Notification Preferences */}
        <div className="space-y-5">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5">
              <Bell className="w-5 h-5 text-[#168AAD]" />
              <h2 className="text-lg font-bold text-[#102A43]">Area Alert Subscriptions</h2>
            </div>
            <form onSubmit={handleSubscribeArea} className="flex gap-2">
              <input
                type="text"
                value={areaInput}
                onChange={(e) => setAreaInput(e.target.value)}
                placeholder="Add neighborhood (e.g., Hebbal)"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-[#168AAD]"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#168AAD] text-white text-sm font-semibold">
                Add
              </button>
            </form>
            <div className="flex flex-wrap gap-2">
              {subscribedAreas.map((area) => (
                <span
                  key={area}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#168AAD]/10 text-[#168AAD] text-xs font-semibold"
                >
                  {area}
                  <button
                    onClick={() => setSubscribedAreas((prev) => prev.filter((x) => x !== area))}
                    className="hover:text-red-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-3">
              <h3 className="text-sm font-bold text-[#102A43]">Notification Channels</h3>
              <label className="flex items-center justify-between text-sm text-slate-700 cursor-pointer">
                <span>Email Alerts</span>
                <input
                  type="checkbox"
                  checked={emailEnabled}
                  onChange={(e) => {
                    setEmailEnabled(e.target.checked);
                    addToast('info', `Email alerts ${e.target.checked ? 'enabled' : 'disabled'}.`);
                  }}
                  className="w-4 h-4 accent-[#168AAD]"
                />
              </label>
              <label className="flex items-center justify-between text-sm text-slate-700 cursor-pointer">
                <span>In-App Notifications</span>
                <input
                  type="checkbox"
                  checked={inAppEnabled}
                  onChange={(e) => {
                    setInAppEnabled(e.target.checked);
                    addToast('info', `In-app notifications ${e.target.checked ? 'enabled' : 'disabled'}.`);
                  }}
                  className="w-4 h-4 accent-[#168AAD]"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 16. PAGE 8: FLOOD SAFETY GUIDE (/safety)
// ============================================================================

const SAFETY_CHECKLIST_ITEMS = [
  'Drinking water (at least 3 liters per person per day for 3 days)',
  'Non-perishable food items & manual can opener',
  'Flashlight, extra batteries, and charged power bank',
  'First-aid kit & essential prescription medications',
  'Waterproof pouch for ID cards, insurance & medical records',
  'Whistle to signal for help & emergency rain poncho',
  'Saved list of local emergency numbers & family meeting point',
];

const SafetyGuidePage: React.FC = () => {
  const { addToast } = useApp();
  const [checked, setChecked] = useState<Record<number, boolean>>({ 0: true, 2: true });

  const toggleItem = (idx: number) => setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }));
  const completedCount = Object.values(checked).filter(Boolean).length;
  const progress = Math.round((completedCount / SAFETY_CHECKLIST_ITEMS.length) * 100);

  const handleDownloadChecklist = () => {
    const content = [
      'FLOODWATCH - EMERGENCY PREPAREDNESS CHECKLIST',
      '==============================================',
      'Note: General flood preparedness guidance. Always follow official local emergency instructions.',
      '',
      ...SAFETY_CHECKLIST_ITEMS.map((item, i) => `[${checked[i] ? 'X' : ' '}] ${item}`),
      '',
      'Emergency Reminder: Dial your local official emergency number (e.g., 112 in India/EU, 911 in US/Canada) in life-threatening situations.',
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'FloodWatch-Safety-Checklist.txt';
    a.click();
    URL.revokeObjectURL(url);
    addToast('success', 'Safety checklist downloaded!');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" /> Verified Standard Flood Safety Guidance
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102A43] font-['Poppins']">Flood Safety Guide</h1>
          <p className="text-slate-600 mt-1">Actionable steps to protect yourself and your family before, during, and after a flood.</p>
        </div>
        <button
          onClick={handleDownloadChecklist}
          className="px-5 py-2.5 rounded-xl bg-[#102A43] hover:bg-[#1D3557] text-white text-sm font-semibold inline-flex items-center gap-2 self-start"
        >
          <Download className="w-4 h-4" /> Download Safety Checklist
        </button>
      </div>

      {/* Before / During / After */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            phase: 'Before a Flood',
            color: 'border-t-[#168AAD]',
            icon: CloudRain,
            tips: [
              'Prepare a waterproof emergency kit with food, water, and medicines.',
              'Save official local emergency & disaster helpline contacts.',
              'Monitor official meteorological warnings and neighborhood alerts.',
              'Identify elevated evacuation routes away from low-lying underpasses.',
            ],
          },
          {
            phase: 'During a Flood',
            color: 'border-t-[#E63946]',
            icon: AlertTriangle,
            tips: [
              'Never walk or drive through floodwater—6 inches can knock you down.',
              'Stay far away from electric poles, transformers, and downed wires.',
              'Move immediately to higher ground or upper floors if water rises.',
              'Follow official evacuation orders without delay.',
            ],
          },
          {
            phase: 'After a Flood',
            color: 'border-t-[#2A9D8F]',
            icon: ShieldCheck,
            tips: [
              'Avoid contact with standing floodwater—it may be contaminated.',
              'Have a qualified electrician check wiring before turning power back on.',
              'Boil or purify drinking water until local authorities confirm safety.',
              'Follow local authority guidance before re-entering damaged buildings.',
            ],
          },
        ].map((card) => (
          <div key={card.phase} className={`bg-white rounded-2xl p-6 border border-slate-200 border-t-4 ${card.color} shadow-sm space-y-4`}>
            <div className="flex items-center gap-2.5">
              <card.icon className="w-6 h-6 text-[#102A43]" />
              <h2 className="text-xl font-bold text-[#102A43]">{card.phase}</h2>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-600">
              {card.tips.map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#168AAD] shrink-0 mt-0.5" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Interactive Preparedness Checklist + Emergency Contact Guidance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#102A43]">Interactive Emergency Preparedness Checklist</h2>
            <span className="text-sm font-bold text-[#168AAD]">{progress}% Ready</span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-[#2A9D8F] transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
          <div className="space-y-2.5">
            {SAFETY_CHECKLIST_ITEMS.map((item, idx) => (
              <button
                key={idx}
                onClick={() => toggleItem(idx)}
                className={`w-full text-left p-3.5 rounded-xl border flex items-center gap-3 transition-colors ${
                  checked[idx] ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-[#243B53]'
                }`}
              >
                {checked[idx] ? (
                  <CheckSquare className="w-5 h-5 text-[#2A9D8F] shrink-0" />
                ) : (
                  <Square className="w-5 h-5 text-slate-400 shrink-0" />
                )}
                <span className={`text-sm font-medium ${checked[idx] ? 'line-through opacity-75' : ''}`}>{item}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="bg-[#102A43] text-white rounded-3xl p-6 sm:p-8 space-y-4">
          <Siren className="w-8 h-8 text-[#E63946]" />
          <h2 className="text-xl font-bold">Emergency Contact Guidance</h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            In any life-threatening flood emergency, stranded situation, or medical crisis, immediately call your
            country’s official emergency helpline:
          </p>
          <div className="space-y-2 text-sm bg-white/10 p-4 rounded-2xl">
            <div><strong>India / EU:</strong> Dial 112 (National Emergency Number)</div>
            <div><strong>US / Canada:</strong> Dial 911</div>
            <div><strong>UK:</strong> Dial 999</div>
          </div>
          <p className="text-xs text-slate-400">
            FloodWatch does not dispatch ambulances or rescue boats directly. Always contact official emergency
            services first.
          </p>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 17. PAGE 9: COMMUNITY & VOLUNTEERS (/community)
// ============================================================================

const CommunityPage: React.FC = () => {
  const { reports, volunteers, submitVolunteer, currentUser } = useApp();
  const [fullName, setFullName] = useState(currentUser?.full_name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [city, setCity] = useState('');
  const [interest, setInterest] = useState('Field Verification & Mapping');
  const [availability, setAvailability] = useState('Weekends & Evenings');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !city.trim()) return;
    submitVolunteer({
      user_id: currentUser?.id,
      full_name: fullName.trim(),
      email: email.trim(),
      city: city.trim(),
      interest,
      availability,
    });
    setSubmitted(true);
    setCity('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div className="max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-widest text-[#168AAD]">People Power</span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#102A43] mt-1 font-['Poppins']">
          FloodWatch Community & Volunteer Network
        </h1>
        <p className="text-slate-600 mt-2">
          Citizens and local volunteers are the backbone of hyper-local flood awareness. Explore community impact and
          register to help verify reports and share safety guidance.
        </p>
      </div>

      {/* Community Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="text-3xl font-extrabold text-[#168AAD] font-['Poppins']">{reports.length}</div>
          <div className="text-sm font-semibold text-[#102A43] mt-1">Community Reports Logged</div>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="text-3xl font-extrabold text-[#2A9D8F] font-['Poppins']">{volunteers.length}</div>
          <div className="text-sm font-semibold text-[#102A43] mt-1">Registered Volunteers</div>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
          <div className="text-3xl font-extrabold text-[#F4A261] font-['Poppins']">24/7</div>
          <div className="text-sm font-semibold text-[#102A43] mt-1">Community Monitoring Coverage</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Verified Volunteer Contributions (Sample) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#102A43]">Active Volunteer Contributors</h2>
            <SourceBadge isDemo />
          </div>
          <div className="space-y-3">
            {volunteers.map((v) => (
              <div key={v.id} className="bg-white rounded-2xl p-5 border border-slate-200 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-full bg-[#168AAD]/15 text-[#168AAD] font-bold flex items-center justify-center">
                    {v.full_name.charAt(0)}
                  </div>
                  <div>
                    <div className="font-bold text-[#102A43]">{v.full_name}</div>
                    <div className="text-xs text-slate-500">{v.interest} • {v.city}</div>
                  </div>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                  {v.availability}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Volunteer Registration Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
          <h2 className="text-2xl font-bold text-[#102A43] mb-2">Become a FloodWatch Volunteer</h2>
          <p className="text-sm text-slate-600 mb-6">
            Sign up to assist with neighborhood flood verification, drainage awareness, and community safety outreach.
          </p>
          {submitted ? (
            <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-[#2A9D8F] mx-auto" />
              <div className="font-bold text-emerald-900">Application Submitted!</div>
              <p className="text-xs text-emerald-700">Thank you for joining the FloodWatch volunteer network.</p>
              <button onClick={() => setSubmitted(false)} className="text-xs font-semibold text-[#168AAD] underline pt-2">
                Register another volunteer
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#102A43] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g., Bengaluru"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Area of Interest</label>
                  <select
                    value={interest}
                    onChange={(e) => setInterest(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option>Field Verification & Mapping</option>
                    <option>Community Safety Outreach</option>
                    <option>Drainage Monitoring & Alerts</option>
                    <option>Emergency Coordination Support</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102A43] mb-1">Availability</label>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option>Weekends & Evenings</option>
                    <option>Weekday Mornings</option>
                    <option>Flexible / On-Call</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#102A43] hover:bg-[#1D3557] text-white font-semibold text-sm cursor-pointer"
              >
                Submit Volunteer Application
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 18. PAGE 10: CONTACT US (/contact)
// ============================================================================

const ContactPage: React.FC = () => {
  const { submitContact } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const faqs = [
    {
      q: 'Is FloodWatch an official government emergency service?',
      a: 'No. FloodWatch is a community-powered flood reporting and awareness platform. In life-threatening emergencies, always call your local official emergency number first.',
    },
    {
      q: 'How are flood reports verified?',
      a: 'New reports start as Unverified. Authenticated community members can confirm nearby incidents, and authorized FloodWatch administrators review and mark reports as Verified or Rejected.',
    },
    {
      q: 'Is my phone number or email shared publicly when I submit a report?',
      a: 'No. Reporter contact details are strictly private and never displayed on public report pages or map popups.',
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    submitContact({ name: name.trim(), email: email.trim(), subject: subject.trim() || 'General Inquiry', message: message.trim() });
    setSent(true);
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div>
        <h1 className="text-3xl font-extrabold text-[#102A43] font-['Poppins']">Contact FloodWatch</h1>
        <p className="text-sm text-slate-600 mt-1">Questions, feedback, or partnership inquiries? Reach out to our project team.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
          <h2 className="text-xl font-bold text-[#102A43] mb-4">Send Us a Message</h2>
          {sent ? (
            <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-[#2A9D8F] mx-auto" />
              <div className="font-bold text-emerald-900">Message Sent Successfully!</div>
              <p className="text-xs text-emerald-700">Our project team will review your inquiry shortly.</p>
              <button onClick={() => setSent(false)} className="text-xs font-semibold text-[#168AAD] underline pt-2">
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name *"
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address *"
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can we help? *"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
              <button type="submit" className="w-full py-3 rounded-xl bg-[#168AAD] hover:bg-[#102A43] text-white font-semibold text-sm transition-colors">
                Send Message
              </button>
            </form>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 space-y-3">
            <h2 className="text-lg font-bold text-[#102A43]">Project Team & General Support</h2>
            <p className="text-sm text-slate-600 flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#168AAD]" /> support@floodwatch.community
            </p>
            <p className="text-xs text-slate-500">
              For platform bug reports, volunteer onboarding, or academic/civic collaboration inquiries. Please do not
              use this form for active life-threatening emergencies.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 space-y-3">
            <h2 className="text-lg font-bold text-[#102A43] flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-[#168AAD]" /> Frequently Asked Questions
            </h2>
            <div className="space-y-2">
              {faqs.map((faq, idx) => (
                <div key={idx} className="border border-slate-200 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                    className="w-full px-4 py-3 text-left text-sm font-semibold text-[#102A43] flex items-center justify-between bg-slate-50"
                  >
                    <span>{faq.q}</span>
                    {openFaq === idx ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {openFaq === idx && <div className="px-4 py-3 text-xs text-slate-600 leading-relaxed">{faq.a}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 19. PAGE 11: LOGIN & SIGNUP (/login and /signup)
// ============================================================================

const AuthPage: React.FC<{ mode: 'login' | 'signup' }> = ({ mode }) => {
  const { login, demoLogin, signup, navigate, addToast } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [showReset, setShowReset] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'login') {
      const res = login(email, password);
      if (!res.ok) setError(res.error || 'Login failed');
      else navigate('/dashboard');
    } else {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      const res = signup(fullName, email, password);
      if (!res.ok) setError(res.error || 'Signup failed');
      else navigate('/dashboard');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-md space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#102A43] to-[#168AAD] text-white flex items-center justify-center mx-auto mb-3">
            <Droplets className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#102A43] font-['Poppins']">
            {mode === 'login' ? 'Sign In to FloodWatch' : 'Create Your Account'}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {mode === 'login'
              ? 'Access your dashboard, confirm incidents, and manage alerts.'
              : 'Join the community flood reporting and alert network.'}
          </p>
        </div>

        {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#102A43] mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-[#102A43] mb-1">Confirm Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          )}

          {mode === 'login' && (
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="accent-[#168AAD]" />
                Remember me
              </label>
              <button type="button" onClick={() => setShowReset(!showReset)} className="text-[#168AAD] font-semibold hover:underline">
                Forgot password?
              </button>
            </div>
          )}

          {showReset && (
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900 space-y-2">
              <p>In demo mode, use the Quick Demo Login buttons below or enter any registered email.</p>
              <button
                type="button"
                onClick={() => {
                  addToast('info', 'Password reset instructions sent (Demo Mode).');
                  setShowReset(false);
                }}
                className="font-semibold text-[#168AAD] underline"
              >
                Send Demo Reset Link
              </button>
            </div>
          )}

          <button type="submit" className="w-full py-3 rounded-xl bg-[#102A43] hover:bg-[#1D3557] text-white font-semibold text-sm cursor-pointer">
            {mode === 'login' ? 'Log In' : 'Create Account'}
          </button>
        </form>

        {/* Quick Demo Login Buttons */}
        <div className="pt-4 border-t border-slate-100 space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">
            Instant Demo Evaluation Accounts
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => {
                demoLogin('citizen');
                navigate('/dashboard');
              }}
              className="py-2.5 px-3 rounded-xl bg-[#168AAD]/10 hover:bg-[#168AAD]/20 text-[#168AAD] text-xs font-bold cursor-pointer"
            >
              Demo Citizen
            </button>
            <button
              onClick={() => {
                demoLogin('admin');
                navigate('/admin');
              }}
              className="py-2.5 px-3 rounded-xl bg-[#102A43]/10 hover:bg-[#102A43]/20 text-[#102A43] text-xs font-bold cursor-pointer"
            >
              Demo Admin
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500">
          {mode === 'login' ? (
            <>
              Don’t have an account?{' '}
              <button onClick={() => navigate('/signup')} className="text-[#168AAD] font-semibold hover:underline">
                Sign Up
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button onClick={() => navigate('/login')} className="text-[#168AAD] font-semibold hover:underline">
                Log In
              </button>
            </>
          )}
        </p>
      </div>
    </div>
  );
};

// ============================================================================
// 20. PAGE 12: USER DASHBOARD (/dashboard)
// ============================================================================

const UserDashboardPage: React.FC = () => {
  const { currentUser, reports, confirmations, navigate, updateReport, deleteReport, updateProfile } = useApp();
  const [tab, setTab] = useState<'reports' | 'profile'>('reports');
  const [editingReport, setEditingReport] = useState<FloodReport | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [profileName, setProfileName] = useState(currentUser?.full_name || '');

  if (!currentUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <Lock className="w-12 h-12 text-[#168AAD] mx-auto" />
        <h1 className="text-2xl font-bold text-[#102A43]">Sign In Required</h1>
        <p className="text-sm text-slate-600">Please log in to view your submitted flood reports and preferences.</p>
        <button onClick={() => navigate('/login')} className="px-6 py-2.5 rounded-xl bg-[#102A43] text-white text-sm font-semibold">
          Go to Login
        </button>
      </div>
    );
  }

  const myReports = reports.filter((r) => r.user_id === currentUser.id);
  const myActive = myReports.filter((r) => r.status !== 'Resolved').length;
  const myResolved = myReports.filter((r) => r.status === 'Resolved').length;
  const myConfirmed = confirmations.filter((c) => c.user_id === currentUser.id).length;

  const openEdit = (r: FloodReport) => {
    setEditingReport(r);
    setEditTitle(r.title);
    setEditDesc(r.description);
  };

  const saveEdit = () => {
    if (!editingReport) return;
    updateReport(editingReport.id, { title: editTitle, description: editDesc });
    setEditingReport(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#102A43] font-['Poppins']">Welcome, {currentUser.full_name}</h1>
          <p className="text-sm text-slate-600">Track your flood reports, status updates, and notification settings.</p>
        </div>
        <button
          onClick={() => navigate('/report')}
          className="px-5 py-2.5 rounded-xl bg-[#E63946] text-white text-sm font-semibold inline-flex items-center gap-2 self-start"
        >
          <PlusCircle className="w-4 h-4" /> Report New Flood
        </button>
      </div>

      {/* 4 Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Submitted', val: myReports.length },
          { label: 'Active Reports', val: myActive },
          { label: 'Resolved Reports', val: myResolved },
          { label: 'Incidents Confirmed', val: myConfirmed },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
            <div className="text-xs font-semibold text-slate-500 uppercase">{s.label}</div>
            <div className="text-3xl font-extrabold text-[#102A43] mt-1">{s.val}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setTab('reports')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === 'reports' ? 'bg-[#102A43] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          My Reports ({myReports.length})
        </button>
        <button
          onClick={() => setTab('profile')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold ${tab === 'profile' ? 'bg-[#102A43] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          Profile & Preferences
        </button>
      </div>

      {tab === 'reports' ? (
        <div className="space-y-4">
          {myReports.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-500 text-sm">
              You haven’t submitted any flood reports yet.
            </div>
          ) : (
            myReports.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-[#168AAD]">{r.id}</span>
                    <SeverityBadge severity={r.severity} />
                    <VerificationBadge status={r.verification_status} />
                    <IncidentStatusBadge status={r.status} />
                  </div>
                  <h3 className="font-bold text-[#102A43]">{r.title}</h3>
                  <p className="text-xs text-slate-500">{r.location_name} • {formatDateTime(r.created_at)}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => navigate(`/reports/${r.id}`)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-[#102A43]"
                  >
                    View
                  </button>
                  <button
                    onClick={() => openEdit(r)}
                    className="px-3 py-1.5 rounded-lg bg-[#168AAD]/10 hover:bg-[#168AAD]/20 text-xs font-semibold text-[#168AAD] flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => deleteReport(r.id)}
                    className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-600 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 max-w-xl space-y-4">
          <h2 className="text-lg font-bold text-[#102A43]">Profile Management</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
            <input type="text" disabled value={currentUser.email} className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500" />
          </div>
          <button
            onClick={() => updateProfile({ full_name: profileName })}
            className="px-5 py-2.5 rounded-xl bg-[#102A43] text-white text-sm font-semibold"
          >
            Save Changes
          </button>
        </div>
      )}

      {/* Edit Modal */}
      {editingReport && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-[#102A43]">Edit Report {editingReport.id}</h3>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <textarea
              rows={4}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditingReport(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold">
                Cancel
              </button>
              <button onClick={saveEdit} className="px-4 py-2 rounded-xl bg-[#168AAD] text-white text-sm font-semibold">
                Save Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 21. PAGE 13: ADMIN DASHBOARD (/admin)
// ============================================================================

const AdminDashboardPage: React.FC = () => {
  const {
    currentUser,
    demoLogin,
    reports,
    users,
    alerts,
    supabaseConfigured,
    updateReport,
    addOfficialUpdate,
    createAlert,
    toggleAlertActive,
    deleteAlert,
    toggleUserRole,
    addToast,
  } = useApp();

  const [tab, setTab] = useState<'moderation' | 'map' | 'alerts' | 'users' | 'backend'>('moderation');
  const [updateModalReportId, setUpdateModalReportId] = useState<string | null>(null);
  const [officialMsg, setOfficialMsg] = useState('');
  const [newAlertTitle, setNewAlertTitle] = useState('');
  const [newAlertArea, setNewAlertArea] = useState('');
  const [newAlertSeverity, setNewAlertSeverity] = useState<SeverityLevel>('High');
  const [newAlertDesc, setNewAlertDesc] = useState('');
  const [copiedSql, setCopiedSql] = useState(false);

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <Shield className="w-12 h-12 text-[#E63946] mx-auto" />
        <h1 className="text-2xl font-bold text-[#102A43]">Administrator Access Required</h1>
        <p className="text-sm text-slate-600">
          This portal is protected by Role-Based Access Control (RBAC). Sign in with an Administrator account to verify
          reports, manage alerts, and oversee users.
        </p>
        <button
          onClick={() => demoLogin('admin')}
          className="px-6 py-2.5 rounded-xl bg-[#102A43] text-white text-sm font-semibold cursor-pointer"
        >
          Sign In as Demo Administrator
        </button>
      </div>
    );
  }

  const stats = [
    { label: 'Total Reports', val: reports.length },
    { label: 'Pending Review', val: reports.filter((r) => r.verification_status === 'Unverified').length },
    { label: 'Verified Reports', val: reports.filter((r) => r.verification_status === 'Verified').length },
    { label: 'Critical Incidents', val: reports.filter((r) => r.severity === 'Critical').length },
    { label: 'Resolved', val: reports.filter((r) => r.status === 'Resolved').length },
    { label: 'Registered Users', val: users.length },
  ];

  const handlePostOfficialUpdate = () => {
    if (!updateModalReportId || !officialMsg.trim()) return;
    addOfficialUpdate(updateModalReportId, officialMsg.trim());
    setOfficialMsg('');
    setUpdateModalReportId(null);
  };

  const handleCreateAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAlertTitle.trim() || !newAlertArea.trim()) return;
    createAlert({
      title: newAlertTitle.trim(),
      affected_area: newAlertArea.trim(),
      severity: newAlertSeverity,
      category: newAlertSeverity === 'Critical' ? 'Critical Flood Alert' : 'High-Risk Warning',
      description: newAlertDesc.trim() || 'Issued via FloodWatch Admin Portal.',
      safety_instructions: ['Avoid affected routes and follow local emergency instructions.'],
      expires_at: new Date(Date.now() + 12 * 3600 * 1000).toISOString(),
      is_active: true,
      is_demo: false,
    });
    setNewAlertTitle('');
    setNewAlertArea('');
    setNewAlertDesc('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#168AAD]">Role-Based Admin Portal</span>
          <h1 className="text-3xl font-extrabold text-[#102A43] font-['Poppins']">Admin Command Dashboard</h1>
        </div>
        <span className="px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold self-start">
          ● Admin: {currentUser.full_name}
        </span>
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
            <div className="text-[11px] font-semibold uppercase text-slate-500">{s.label}</div>
            <div className="text-2xl font-extrabold text-[#102A43] mt-1">{s.val}</div>
          </div>
        ))}
      </div>

      {/* Admin Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'moderation', label: 'Report Moderation' },
          { id: 'map', label: 'Admin Incident Map' },
          { id: 'alerts', label: 'Manage Alerts' },
          { id: 'users', label: 'Manage Users' },
          { id: 'backend', label: 'Supabase & SQL Schema' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold ${
              tab === t.id ? 'bg-[#102A43] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: MODERATION */}
      {tab === 'moderation' && (
        <div className="space-y-4">
          {reports.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#168AAD]">{r.id}</span>
                  <SeverityBadge severity={r.severity} />
                  <VerificationBadge status={r.verification_status} />
                  <IncidentStatusBadge status={r.status} />
                </div>
                <span className="text-xs text-slate-400">{formatDateTime(r.created_at)}</span>
              </div>
              <div className="font-bold text-[#102A43]">{r.title}</div>
              <div className="text-xs text-slate-500">📍 {r.location_name}</div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  onClick={() => updateReport(r.id, { verification_status: 'Verified' })}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  Verify
                </button>
                <button
                  onClick={() => updateReport(r.id, { verification_status: 'Rejected' })}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
                >
                  Reject
                </button>
                <select
                  value={r.status}
                  onChange={(e) => updateReport(r.id, { status: e.target.value as IncidentStatus })}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="Active">Status: Active</option>
                  <option value="Investigating">Status: Investigating</option>
                  <option value="Resolved">Status: Resolved</option>
                </select>
                <select
                  value={r.severity}
                  onChange={(e) => updateReport(r.id, { severity: e.target.value as SeverityLevel })}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {(['Low', 'Moderate', 'High', 'Critical'] as SeverityLevel[]).map((s) => (
                    <option key={s} value={s}>Severity: {s}</option>
                  ))}
                </select>
                <button
                  onClick={() => setUpdateModalReportId(r.id)}
                  className="px-3 py-1.5 rounded-lg bg-[#168AAD]/10 text-[#168AAD] hover:bg-[#168AAD]/20 text-xs font-semibold ml-auto"
                >
                  + Add Official Update
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: ADMIN MAP */}
      {tab === 'map' && <FloodMap reports={reports} heightClass="h-[520px]" />}

      {/* TAB 3: MANAGE ALERTS */}
      {tab === 'alerts' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleCreateAlert} className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4 h-fit">
            <h3 className="font-bold text-[#102A43]">Publish New Flood Alert</h3>
            <input
              type="text"
              required
              value={newAlertTitle}
              onChange={(e) => setNewAlertTitle(e.target.value)}
              placeholder="Alert Title *"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <input
              type="text"
              required
              value={newAlertArea}
              onChange={(e) => setNewAlertArea(e.target.value)}
              placeholder="Affected Area *"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <select
              value={newAlertSeverity}
              onChange={(e) => setNewAlertSeverity(e.target.value as SeverityLevel)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              {(['Low', 'Moderate', 'High', 'Critical'] as SeverityLevel[]).map((s) => (
                <option key={s} value={s}>{s} Severity</option>
              ))}
            </select>
            <textarea
              rows={3}
              value={newAlertDesc}
              onChange={(e) => setNewAlertDesc(e.target.value)}
              placeholder="Alert description & guidance..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#E63946] text-white text-sm font-semibold">
              Publish Alert
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {alerts.map((a) => (
              <div key={a.id} className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <SeverityBadge severity={a.severity} />
                    <span className="text-xs font-bold text-slate-500">{a.is_active ? 'Active' : 'Inactive'}</span>
                  </div>
                  <div className="font-bold text-sm text-[#102A43]">{a.title}</div>
                  <div className="text-xs text-slate-500">{a.affected_area}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => toggleAlertActive(a.id)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold text-[#102A43]"
                  >
                    {a.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    onClick={() => deleteAlert(a.id)}
                    className="p-1.5 rounded-lg bg-red-50 text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: USERS */}
      {tab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-semibold text-[#102A43]">{u.full_name}</td>
                  <td className="px-4 py-3 text-slate-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${u.role === 'admin' ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-600'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleUserRole(u.id)}
                      className="text-xs font-semibold text-[#168AAD] hover:underline"
                    >
                      Switch to {u.role === 'admin' ? 'Citizen' : 'Admin'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 5: SUPABASE & SQL */}
      {tab === 'backend' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-[#102A43] flex items-center gap-2">
                <Database className="w-5 h-5 text-[#168AAD]" /> Supabase PostgreSQL + RLS Schema
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Current Mode: <strong>{supabaseConfigured ? 'Live Supabase Connected' : 'Local Demo Persistence Fallback'}</strong>
              </p>
            </div>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(SUPABASE_SQL_SCHEMA);
                setCopiedSql(true);
                addToast('success', 'Supabase SQL schema copied!');
                setTimeout(() => setCopiedSql(false), 2000);
              }}
              className="px-4 py-2 rounded-xl bg-[#102A43] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              {copiedSql ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedSql ? 'Copied SQL' : 'Copy SQL Schema'}
            </button>
          </div>
          <pre className="bg-[#102A43] text-sky-100 p-4 rounded-2xl text-xs overflow-x-auto max-h-96 leading-relaxed">
            {SUPABASE_SQL_SCHEMA}
          </pre>
        </div>
      )}

      {/* Official Update Modal */}
      {updateModalReportId && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-[#102A43]">Post Official Update ({updateModalReportId})</h3>
            <textarea
              rows={4}
              value={officialMsg}
              onChange={(e) => setOfficialMsg(e.target.value)}
              placeholder="Enter official status update, drainage dispatch note, or traffic advisory..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setUpdateModalReportId(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold">
                Cancel
              </button>
              <button onClick={handlePostOfficialUpdate} className="px-4 py-2 rounded-xl bg-[#168AAD] text-white text-sm font-semibold">
                Post Update
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 22. ROUTER & MAIN APP SHELL
// ============================================================================

const PageRouter: React.FC = () => {
  const { route } = useApp();

  if (route.startsWith('/reports/')) {
    const id = route.replace('/reports/', '').split('?')[0];
    return <ReportDetailsPage reportId={id} />;
  }

  switch (route) {
    case '/':
      return <HomePage />;
    case '/about':
      return <AboutPage />;
    case '/report':
      return <ReportFloodPage />;
    case '/map':
      return <LiveMapPage />;
    case '/reports':
      return <ReportsDirectoryPage />;
    case '/alerts':
      return <AlertsPage />;
    case '/safety':
      return <SafetyGuidePage />;
    case '/community':
      return <CommunityPage />;
    case '/contact':
      return <ContactPage />;
    case '/login':
      return <AuthPage mode="login" />;
    case '/signup':
      return <AuthPage mode="signup" />;
    case '/dashboard':
      return <UserDashboardPage />;
    case '/admin':
      return <AdminDashboardPage />;
    default:
      return <HomePage />;
  }
};

export default function App() {
  // Load Inter & Poppins Google Fonts once
  useEffect(() => {
    if (!document.getElementById('fw-google-fonts')) {
      const link = document.createElement('link');
      link.id = 'fw-google-fonts';
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@600;700;800;900&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  return (
    <AppProvider>
      <div className="min-h-screen flex flex-col bg-[#F4F9FC] text-[#243B53] font-['Inter',sans-serif]">
        <Navbar />
        <main className="flex-1">
          <PageRouter />
        </main>
        <Footer />
        <ToastContainer />
      </div>
    </AppProvider>
  );
}