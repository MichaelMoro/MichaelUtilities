export interface Event {
  id: string;
  title: string;
  description: string;
  startDate: Date;
  endDate?: Date;
  status: EventStatus;
  imageUrl?: string;
  maxParticipants?: number;
  price?: number;
  category?: string;
  venueId: string;
  venue?: Venue;
  createdByUserId: string;
}

export enum EventStatus {
  Draft = 'Draft',
  Published = 'Published',
  Cancelled = 'Cancelled',
  Completed = 'Completed'
}

export interface Venue {
  id: string;
  name: string;
  description: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  phoneNumber?: string;
  website?: string;
  logoUrl?: string;
}