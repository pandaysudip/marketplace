'use client';
import { useCallback, useEffect, useState } from 'react';
export type Coords = { lat: number; lng: number };
export const CITIES: Record<string, Coords> = {
  Kathmandu: { lat: 27.7172, lng: 85.324 }, Lalitpur: { lat: 27.6588, lng: 85.3247 }, Bhaktapur: { lat: 27.671, lng: 85.4298 },
  Pokhara: { lat: 28.2096, lng: 83.9856 }, Biratnagar: { lat: 26.4525, lng: 87.2718 }, Butwal: { lat: 27.7006, lng: 83.4483 },
};
export function useLocation() {
  const [coords, setCoords] = useState<Coords | null>(null);
  const [status, setStatus] = useState<'idle' | 'asking' | 'granted' | 'denied' | 'unsupported'>('idle');
  const request = useCallback(() => {
    if (!navigator.geolocation) return setStatus('unsupported');
    setStatus('asking');
    navigator.geolocation.getCurrentPosition(
      (p) => { setCoords({ lat: p.coords.latitude, lng: p.coords.longitude }); setStatus('granted'); },
      () => setStatus('denied'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  }, []);
  // if permission was already granted earlier, use it silently
  useEffect(() => {
    navigator.permissions?.query({ name: 'geolocation' as PermissionName })
      .then((r) => { if (r.state === 'granted') request(); }).catch(() => {});
  }, [request]);
  return { coords, status, request, setCoords };
}
