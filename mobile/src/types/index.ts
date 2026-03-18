// ── Core Types ──

export interface User {
  id: string;
  name: string;
  email: string;
  bio: string | null;
  martiniOrder: string | null;
  strength: string | null;
  city: string | null;
  createdAt: string;
  stats?: {
    martiniCount: number;
    avgOliveScore: number | null;
    wantToTryCount: number;
  };
}

export interface Venue {
  id: string;
  name: string;
  address: string;
  neighborhood: string;
  resyUrl: string | null;
  note: string | null;
  hours: string | null;
  latitude: number | null;
  longitude: number | null;
  avgVenueRating: number | null;
  avgMartiniRating: number | null;
  ratingCount?: number;
  raterCount?: number;
  googleSummary?: string | null;
  createdAt: string;
  addedBy: string;
  bestForTags?: BestForTagCount[];
  venueRatings?: VenueRating[];
  martiniRatings?: MartiniRating[];
}

export interface MartiniRating {
  id: string;
  userId: string;
  venueId: string;
  martiniName: string;
  spirit: string | null;
  style: string | null;
  strength: string | null;
  oliveRating: number;
  reviewText: string | null;
  createdAt: string;
  completedWantToTry?: boolean;
  user?: User;
  venue?: Venue;
}

export interface VenueRating {
  id: string;
  userId: string;
  venueId: string;
  oliveRating: number;
  reviewText: string | null;
  createdAt: string;
  completedWantToTry?: boolean;
  bestForTags?: BestForTag[];
  user?: User;
  venue?: Venue;
}

export interface BestForTag {
  id: string;
  name: string;
}

export interface BestForTagCount extends BestForTag {
  count: number;
}

// Feed item is a martini rating, venue rating, or want-to-try
export interface FeedItem {
  id: string;
  type: 'martini' | 'venue' | 'wantToTry';
  userId: string;
  venueId: string;
  oliveRating?: number;
  reviewText?: string | null;
  createdAt: string;
  martiniName?: string;
  bestForTags?: BestForTag[];
  user: User;
  venue: Venue;
}

// ── API Request Types ──

export interface SignupRequest {
  name: string;
  email: string;
  password: string;
  inviteCode: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CreateVenueRequest {
  name: string;
  address: string;
  neighborhood: string;
  resyUrl?: string;
}

export interface CreateMartiniRatingRequest {
  martiniName?: string;
  spirit?: string;
  style?: string;
  strength?: string;
  oliveRating: number;
  reviewText?: string;
}

export interface CreateVenueRatingRequest {
  oliveRating: number;
  bestForTagIds: string[];
  reviewText?: string;
}

export interface VenueSearchParams {
  search?: string;
  minRating?: number;
  bestFor?: string;
}
