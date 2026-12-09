import {
  RideAvailabilityReason,
  RideLocationType,
} from '@/common/enums/rider-service-area.enum';

export interface RideLocation {
  type: RideLocationType;
  index: number;
  latitude: number;
  longitude: number;
}

export interface RideServiceAreaInfo {
  id: string;
  code: string;
  name: string;
}

export interface RideLocationAvailability {
  type: RideLocationType;
  index: number;
  latitude: number;
  longitude: number;
  available: boolean;
  reason: RideAvailabilityReason;
  serviceArea: RideServiceAreaInfo | null;
}

export interface RideAvailabilityResult {
  available: boolean;
  message: string;
  locations: RideLocationAvailability[];
}

export interface ServiceAreaEvaluation {
  available: boolean;
  reason: RideAvailabilityReason;
}

export interface LocalTime {
  weekday: string;
  hour: number;
  minute: number;
}