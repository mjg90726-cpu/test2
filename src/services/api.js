/**
 * Lakshya QR Scanner — API Service Layer
 *
 * BASE_URL is set via VITE_API_BASE_URL in your .env file.
 * All requests automatically attach the JWT from localStorage.
 *
 * Backend team: Every function maps to a documented API endpoint.
 */

import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// ── Axios instance ────────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lakshya_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally — token expired / invalid
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('lakshya_token');
      localStorage.removeItem('lakshya_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────

/**
 * POST /auth/login
 * Body: { email, password }
 * Response: { token, user: { _id, name, email, role, assignedEvents } }
 */
export const login = async (email, password) => {
  const { data } = await api.post('/auth/login', { email, password });
  return data;
};

/**
 * GET /auth/me
 * Response: { _id, name, email, role, assignedEvents }
 */
export const getMe = async () => {
  const { data } = await api.get('/auth/me');
  return data;
};

// ── Ticket Verification ───────────────────────────────────────────────────────

/**
 * GET /tickets/verify/:ticket_id
 * 
 * As per spec: verifies that:
 *   - ticket exists
 *   - ticket belongs to the event (eventId from coordinator context)
 *   - ticket has not already been used
 *
 * Response shape expected:
 * {
 *   status: 'valid' | 'already_used' | 'invalid' | 'wrong_event',
 *   ticket: {
 *     ticketId: string,
 *     status: 'active' | 'used' | 'cancelled',
 *     userId: string,
 *     eventId: string,
 *   },
 *   participant: {
 *     name: string,
 *     email: string,
 *     college: string,
 *     phone: string,
 *   },
 *   event: {
 *     title: string,
 *     eventType: 'solo' | 'team',
 *   },
 *   team?: {
 *     teamName: string,
 *     members: [{ name: string, email: string }],
 *   }
 * }
 */

// Mock responses for development testing (when backend is not available)
const MOCK_TICKETS = {
  'TKT-2025-001': {
    status: 'valid',
    ticket: { ticketId: 'TKT-2025-001', status: 'active', userId: 'user1', eventId: 'event1' },
    participant: { name: 'Rahul Mehta', email: 'rahul@college.edu', college: 'NIT Surat', phone: '9876543210' },
    event: { title: 'HackStorm 2025', eventType: 'team' },
    team: { teamName: 'ByteBusters', members: [{ name: 'Rahul Mehta', email: 'rahul@college.edu' }, { name: 'Priya Shah', email: 'priya@college.edu' }] }
  },
  'TKT-2025-002': {
    status: 'already_used',
    ticket: { ticketId: 'TKT-2025-002', status: 'used', userId: 'user2', eventId: 'event1' },
    participant: { name: 'Anjali Singh', email: 'anjali@college.edu', college: 'BITS Pilani', phone: '8765432109' },
    event: { title: 'HackStorm 2025', eventType: 'team' },
    team: { teamName: 'CodeWizards', members: [{ name: 'Anjali Singh', email: 'anjali@college.edu' }, { name: 'Vikram Kumar', email: 'vikram@college.edu' }] }
  },
  'TKT-2025-999': {
    status: 'invalid',
    ticket: null,
    participant: null,
    event: null,
    team: null
  },
  'TKT-WRONG-001': {
    status: 'wrong_event',
    ticket: { ticketId: 'TKT-WRONG-001', status: 'active', userId: 'user3', eventId: 'event2' },
    participant: { name: 'Neha Patel', email: 'neha@college.edu', college: 'IIT Delhi', phone: '7654321098' },
    event: { title: 'Design Contest 2025', eventType: 'solo' },
    team: null
  }
};

export const verifyTicket = async (ticketId) => {
  try {
    // Try real backend first
    const { data } = await api.get(`/tickets/verify/${ticketId}`);
    return data;
  } catch (err) {
    // Fallback to mock data for development testing
    if (import.meta.env.DEV && MOCK_TICKETS[ticketId]) {
      console.log(`[DEV MODE] Using mock response for ${ticketId}`);
      return MOCK_TICKETS[ticketId];
    }
    // If not in dev or no mock, throw the original error
    throw err;
  }
};

/**
 * PATCH /tickets/:ticket_id/mark-entry
 * Marks ticket as 'used' after coordinator confirms entry.
 *
 * Response: { success: true, message: string }
 */
export const markTicketEntry = async (ticketId) => {
  try {
    const { data } = await api.patch(`/tickets/${ticketId}/mark-entry`);
    return data;
  } catch (err) {
    // Mock response for development testing
    if (import.meta.env.DEV) {
      console.log(`[DEV MODE] Mocking mark-entry for ${ticketId}`);
      return { success: true, message: 'Entry marked successfully (mock).' };
    }
    throw err;
  }
};

// ── Events (Coordinator view) ─────────────────────────────────────────────────

/**
 * GET /events/assigned
 * Returns events assigned to the currently logged-in coordinator.
 *
 * Response: [{ _id, title, slug, eventType, capacity, ... }]
 */
export const getAssignedEvents = async () => {
  try {
    const { data } = await api.get('/events/assigned');
    return data;
  } catch (err) {
    // Mock response for development testing
    if (import.meta.env.DEV) {
      console.log('[DEV MODE] Using mock events');
      return [ { _id: 'event1', title: 'HackStorm 2025', slug: 'hackstorm-2025', eventType: 'team', capacity: 200 } ];
    }
    throw err;
  }
};

/**
 * GET /events/:eventId/participants
 * Returns participant list for a given event.
 */
export const getEventParticipants = async (eventId) => {
  const { data } = await api.get(`/events/${eventId}/participants`);
  return data;
};

export default api;
