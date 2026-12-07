import { BadRequestException } from '@nestjs/common';

interface GeoJSONMultiPolygon {
  type: 'MultiPolygon';
  coordinates: number[][][][];
}

export function validateMultiPolygon(
  boundary: GeoJSONMultiPolygon,
): void {
  if (!boundary || boundary.type !== 'MultiPolygon') {
    throw new BadRequestException(
      'Boundary must be a MultiPolygon',
    );
  }

  if (
    !Array.isArray(boundary.coordinates) ||
    boundary.coordinates.length === 0
  ) {
    throw new BadRequestException(
      'Boundary coordinates cannot be empty',
    );
  }

  for (const polygon of boundary.coordinates) {
    if (!Array.isArray(polygon) || polygon.length === 0) {
      throw new BadRequestException('Invalid polygon');
    }

    for (const ring of polygon) {
      if (!Array.isArray(ring) || ring.length < 4) {
        throw new BadRequestException(
          'Each polygon ring must contain at least 4 positions',
        );
      }

      for (const position of ring) {
        const [longitude, latitude] = position;

        if (
          !Array.isArray(position) ||
          position.length < 2 ||
          !Number.isFinite(longitude) ||
          !Number.isFinite(latitude) ||
          longitude < -180 ||
          longitude > 180 ||
          latitude < -90 ||
          latitude > 90
        ) {
          throw new BadRequestException(
            'Invalid longitude or latitude',
          );
        }
      }

      const first = ring[0];
      const last = ring[ring.length - 1];

      if (
        first[0] !== last[0] ||
        first[1] !== last[1]
      ) {
        throw new BadRequestException(
          'Polygon ring must be closed',
        );
      }
    }
  }
}