import React, { useMemo, useState } from 'react';
import {
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
} from '@vis.gl/react-google-maps';
import type { Member, ProspectRecord } from '../types/ekasa.ts';
import { MapPin, Building2, School, Users } from 'lucide-react';

interface MapsLocationSectionProps {
  mapsApiKey?: string;
  members: Member[];
  prospects: ProspectRecord[];
  onSelectProspect?: (prospect: ProspectRecord) => void;
}

interface MapMarkerItem {
  id: string;
  title: string;
  subtitle: string;
  kind: 'office' | 'school' | 'city';
  lat: number;
  lng: number;
  count?: number;
}

const EKASA_OFFICE: MapMarkerItem = {
  id: 'ekasa-hq',
  title: 'EKASA · Arch Point Wellness Pvt. Ltd.',
  subtitle: '92/64, Patel Marg, Sector 9, Mansarovar, Jaipur 302020',
  kind: 'office',
  lat: 26.8602,
  lng: 75.7646,
};

export const MapsLocationSection: React.FC<MapsLocationSectionProps> = ({
  mapsApiKey,
  members,
  prospects,
  onSelectProspect,
}) => {
  const [selected, setSelected] = useState<MapMarkerItem | null>(EKASA_OFFICE);
  const [filterKind, setFilterKind] = useState<'all' | 'school' | 'city'>('all');

  const markers = useMemo(() => {
    const list: MapMarkerItem[] = [EKASA_OFFICE];

    // City aggregations from members (use plain Record to avoid shadowing native Map)
    const cityBuckets: Record<string, { lat: number; lng: number; count: number; name: string }> = {};
    for (const m of members) {
      if (m.dpdpDeleted) continue;
      const cityName = (m.city || 'Jaipur').trim();
      const key = cityName.toLowerCase();
      if (!cityBuckets[key]) {
        cityBuckets[key] = {
          name: cityName,
          lat: m.pobLat ?? 26.9124,
          lng: m.pobLng ?? 75.7873,
          count: 0,
        };
      }
      cityBuckets[key].count += 1;
    }

    if (filterKind === 'all' || filterKind === 'city') {
      Object.entries(cityBuckets).forEach(([key, b]) => {
        list.push({
          id: `city-${key}`,
          title: `${b.name} Member Hub`,
          subtitle: `${b.count} member${b.count === 1 ? '' : 's'} registered`,
          kind: 'city',
          lat: b.lat + (key === 'jaipur' ? 0.032 : 0),
          lng: b.lng + (key === 'jaipur' ? 0.025 : 0),
          count: b.count,
        });
      });
    }

    if (filterKind === 'all' || filterKind === 'school') {
      prospects
        .filter((p) => p.type === 'School' || (p.organisation || '').toLowerCase().includes('school'))
        .forEach((p, idx) => {
          list.push({
            id: p.id,
            title: p.name,
            subtitle: p.notes || p.location || 'School outreach prospect',
            kind: 'school',
            lat: (p.lat ?? 26.9124) + (idx % 3) * 0.014 - 0.014,
            lng: (p.lng ?? 75.7873) + ((idx + 1) % 3) * 0.015 - 0.015,
          });
        });
    }

    return list;
  }, [members, prospects, filterKind]);

  return (
    <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-[17px] font-semibold text-[#1A1A1A]">
            EKASA Footprint · Jaipur Centre, Schools &amp; Member Hubs
          </h3>
          <p className="text-[13px] text-[#6E655C]">
            Mansarovar HQ · Active school outreach · Geographic member distribution
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] p-1">
          {(['all', 'school', 'city'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilterKind(k)}
              className={`rounded-md px-3 py-1 text-[12.5px] font-medium transition ${
                filterKind === k
                  ? 'bg-[#6B1E24] text-white'
                  : 'text-[#6E655C] hover:text-[#1A1A1A]'
              }`}
            >
              {k === 'all' ? 'All Pins' : k === 'school' ? 'Schools' : 'Member Cities'}
            </button>
          ))}
        </div>
      </div>

      {!mapsApiKey ? (
        <div className="flex h-[320px] flex-col items-center justify-center rounded-lg border border-dashed border-[#E7DFCF] bg-[#FAF6EF] p-6 text-center">
          <MapPin className="mb-2 h-7 w-7 text-[#6B1E24]" />
          <p className="text-[14px] font-semibold text-[#1A1A1A]">
            Google Maps preview key not loaded in environment
          </p>
          <p className="mt-1 max-w-md text-[13px] text-[#6E655C]">
            Directory summary still available: {markers.length} active locations across Jaipur, Ajmer, Kota, Mumbai, Nagpur, Dausa, and Beawar.
          </p>
        </div>
      ) : (
        <div className="h-[340px] w-full overflow-hidden rounded-lg border border-[#E7DFCF]">
          <GoogleMap
            defaultCenter={{ lat: 26.885, lng: 75.785 }}
            defaultZoom={11}
            mapId="DEMO_MAP_ID"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            gestureHandling="cooperative"
            disableDefaultUI={false}
          >
            {markers.map((item) => {
              const bg =
                item.kind === 'office'
                  ? '#6B1E24'
                  : item.kind === 'school'
                  ? '#C9A227'
                  : '#2E7D4F';
              const glyphColor = item.kind === 'school' ? '#1A1A1A' : '#FFFFFF';
              return (
                <AdvancedMarker
                  key={item.id}
                  position={{ lat: item.lat, lng: item.lng }}
                  title={item.title}
                  onClick={() => {
                    setSelected(item);
                    if (item.kind === 'school' && onSelectProspect) {
                      const found = prospects.find((p) => p.id === item.id);
                      if (found) onSelectProspect(found);
                    }
                  }}
                >
                  <Pin background={bg} borderColor="#4F1519" glyphColor={glyphColor} />
                </AdvancedMarker>
              );
            })}

            {selected && (
              <InfoWindow
                position={{ lat: selected.lat, lng: selected.lng }}
                onCloseClick={() => setSelected(null)}
              >
                <div className="max-w-[230px] p-1 text-[#1A1A1A]">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#6B1E24]">
                    {selected.kind === 'office' ? (
                      <Building2 className="h-3.5 w-3.5" />
                    ) : selected.kind === 'school' ? (
                      <School className="h-3.5 w-3.5" />
                    ) : (
                      <Users className="h-3.5 w-3.5" />
                    )}
                    <span>{selected.kind.toUpperCase()}</span>
                  </div>
                  <p className="mt-0.5 text-[13.5px] font-semibold">{selected.title}</p>
                  <p className="mt-0.5 text-[12px] text-[#6E655C]">{selected.subtitle}</p>
                </div>
              </InfoWindow>
            )}
          </GoogleMap>
        </div>
      )}
    </div>
  );
};
