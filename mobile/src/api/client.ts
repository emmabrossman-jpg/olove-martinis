import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {
  SignupRequest,
  LoginRequest,
  CreateVenueRequest,
  CreateMartiniRatingRequest,
  CreateVenueRatingRequest,
  VenueSearchParams,
  User,
  Venue,
  FeedItem,
  MartiniRating,
  VenueRating,
  BestForTag,
} from '../types';

const API_BASE = __DEV__
  ? Platform.OS === 'web'
    ? 'http://localhost:3000/api/v1'
    : 'http://192.168.1.36:3000/api/v1'
  : 'https://your-production-url.com/api/v1'; // TODO: update for prod

const TOKEN_KEY = 'auth_token';

async function getToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return localStorage.getItem(TOKEN_KEY);
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function setToken(token: string): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  if (Platform.OS === 'web') {
    localStorage.removeItem(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || `HTTP ${res.status}`);
  }

  return res.json();
}

// ── Auth ──

export async function signup(data: SignupRequest): Promise<{ token: string; user: User }> {
  const result = await request<{ token: string; user: User }>('/auth/signup', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  await setToken(result.token);
  return result;
}

export async function login(data: LoginRequest): Promise<{ token: string; user: User }> {
  const result = await request<{ token: string; user: User }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  await setToken(result.token);
  return result;
}

export async function getMe(): Promise<User> {
  return request<User>('/me');
}

export async function updateProfile(data: {
  name?: string;
  bio?: string;
  martiniOrder?: string;
  strength?: string;
  city?: string;
}): Promise<User> {
  return request<User>('/me', {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

// ── Suggest ──

export interface SuggestResult {
  venue: {
    id: string;
    name: string;
    neighborhood: string;
    address: string;
    latitude: number | null;
    longitude: number | null;
    resyUrl: string | null;
  };
  score: number;
  breakdown: { taste: number; community: number; novelty: number; nearby: number };
  avgRating: number | null;
  raterCount: number;
  distanceMiles: number | null;
  reasons: string[];
}

export async function getSuggestion(params?: {
  exclude?: string;
  lat?: number;
  lng?: number;
}): Promise<SuggestResult | null> {
  const query = new URLSearchParams();
  if (params?.exclude) query.set('exclude', params.exclude);
  if (params?.lat) query.set('lat', String(params.lat));
  if (params?.lng) query.set('lng', String(params.lng));
  const qs = query.toString();
  return request<SuggestResult | null>(`/venues/suggest${qs ? `?${qs}` : ''}`);
}

// ── Venues ──

export async function getVenues(params?: VenueSearchParams): Promise<Venue[]> {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.minRating) query.set('min_rating', String(params.minRating));
  if (params?.bestFor) query.set('best_for', params.bestFor);
  const qs = query.toString();
  return request<Venue[]>(`/venues${qs ? `?${qs}` : ''}`);
}

export async function getVenue(id: string): Promise<Venue> {
  return request<Venue>(`/venues/${id}`);
}

export async function createVenue(data: CreateVenueRequest): Promise<Venue> {
  return request<Venue>('/venues', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ── Ratings ──

export async function getFeed(page = 1): Promise<FeedItem[]> {
  return request<FeedItem[]>(`/feed?page=${page}`);
}

export async function createMartiniRating(
  venueId: string,
  data: CreateMartiniRatingRequest
): Promise<MartiniRating> {
  return request<MartiniRating>(`/venues/${venueId}/martini-ratings`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function createVenueRating(
  venueId: string,
  data: CreateVenueRatingRequest
): Promise<VenueRating> {
  return request<VenueRating>(`/venues/${venueId}/venue-ratings`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getMyRatings(): Promise<FeedItem[]> {
  return request<FeedItem[]>('/me/ratings');
}

// ── Want to Try ──

export async function addWantToTry(venueId: string): Promise<void> {
  await request(`/venues/${venueId}/want-to-try`, { method: 'POST' });
}

export async function removeWantToTry(venueId: string): Promise<void> {
  await request(`/venues/${venueId}/want-to-try`, { method: 'DELETE' });
}

export async function getMyWantToTry(): Promise<string[]> {
  return request<string[]>('/me/want-to-try');
}

export interface WantToTryItem {
  id: string;
  venueId: string;
  createdAt: string;
  venue: Venue;
}

export async function getMyWantToTryDetailed(): Promise<WantToTryItem[]> {
  return request<WantToTryItem[]>('/me/want-to-try-venues');
}

// ── Best For Tags ──

export async function getBestForTags(): Promise<BestForTag[]> {
  return request<BestForTag[]>('/best-for-tags');
}
