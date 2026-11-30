import React, { useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { MapPin, Loader2 } from 'lucide-react';

export interface PlaceSelection {
  pob: string;
  city: string;
  lat: number;
  lng: number;
  tz: string;
}

interface PlaceOfBirthInputProps {
  value: string;
  mapsApiKey?: string;
  onChangeText: (text: string) => void;
  onSelectPlace: (selection: PlaceSelection) => void;
  placeholder?: string;
}

function checkQuotaError(err: unknown): boolean {
  const msg = String(err || '');
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('OverQuota') ||
    msg.includes('Quota')
  );
}

interface PlacesAutocompleteSuggestion {
  placePrediction?: {
    text?: { text?: string };
    toPlace: () => {
      displayName?: string | null;
      formattedAddress?: string | null;
      location?: { lat: () => number; lng: () => number } | null;
      fetchFields: (opts: { fields: string[] }) => Promise<void>;
    };
  };
}

type PlacesSessionToken = unknown;

const AutocompleteInner: React.FC<PlaceOfBirthInputProps> = ({
  value,
  mapsApiKey,
  onChangeText,
  onSelectPlace,
  placeholder,
}) => {
  const placesLib = useMapsLibrary('places');
  const [suggestions, setSuggestions] = useState<PlacesAutocompleteSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const tokenRef = useRef<PlacesSessionToken | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!placesLib) return;
    if (!tokenRef.current) {
      tokenRef.current = new placesLib.AutocompleteSessionToken();
    }
  }, [placesLib]);

  const handleInput = (text: string) => {
    onChangeText(text);
    if (!placesLib || text.trim().length < 2) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(async () => {
      try {
        setLoading(true);
        if (!tokenRef.current) {
          tokenRef.current = new placesLib.AutocompleteSessionToken();
        }
        const request = {
          input: text.trim(),
          sessionToken: tokenRef.current,
          includedPrimaryTypes: ['(cities)'],
          region: 'IN',
        };
        const { suggestions: resList } =
          await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions(
            request as Parameters<typeof placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions>[0]
          );
        setSuggestions((resList as PlacesAutocompleteSuggestion[]) || []);
        setOpen(Boolean(resList && resList.length > 0));
      } catch (err) {
        if (checkQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 280);
  };

  const handleChoose = async (suggestion: PlacesAutocompleteSuggestion) => {
    const prediction = suggestion.placePrediction;
    if (!prediction) return;
    try {
      setLoading(true);
      const place = prediction.toPlace();
      await place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] });
      const pob = place.formattedAddress || place.displayName || prediction.text?.text || '';
      const city = (place.displayName || pob.split(',')[0] || 'Jaipur').trim();
      const lat = place.location?.lat() ?? 26.9124;
      const lng = place.location?.lng() ?? 75.7873;

      let tz = 'Asia/Kolkata';
      if (mapsApiKey) {
        try {
          const ts = Math.floor(Date.now() / 1000);
          const tzRes = await fetch(
            `https://maps.googleapis.com/maps/api/timezone/json?location=${lat},${lng}&timestamp=${ts}&key=${encodeURIComponent(
              mapsApiKey
            )}`
          );
          if (tzRes.status === 429) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          } else if (tzRes.ok) {
            const tzJson = (await tzRes.json()) as { status?: string; timeZoneId?: string };
            if (tzJson.status === 'OVER_QUERY_LIMIT') {
              window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
            } else if (tzJson.timeZoneId) {
              tz = tzJson.timeZoneId;
            }
          }
        } catch {
          // fallback to Asia/Kolkata
        }
      }

      tokenRef.current = placesLib ? new placesLib.AutocompleteSessionToken() : null;
      setSuggestions([]);
      setOpen(false);
      onSelectPlace({ pob, city, lat, lng, tz });
    } catch (err) {
      if (checkQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative">
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E655C]" />
        <input
          type="text"
          value={value}
          onChange={(e) => handleInput(e.target.value)}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          placeholder={placeholder || 'Search birth city (e.g. Jaipur, Rajasthan)'}
          className="w-full rounded-lg border border-[#E7DFCF] bg-white py-2 pl-9 pr-8 text-[13.5px] text-[#1A1A1A] outline-none focus:border-[#6B1E24]"
        />
        {loading && (
          <Loader2 className="absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[#6E655C]" />
        )}
      </div>

      {open && suggestions.length > 0 && (
        <ul className="absolute z-30 mt-1 max-h-52 w-full overflow-auto rounded-lg border border-[#E7DFCF] bg-white py-1 shadow-lg">
          {suggestions.map((s, idx) => {
            const label = s.placePrediction?.text?.text || '';
            return (
              <li key={idx}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleChoose(s);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-[#1A1A1A] hover:bg-[#F3ECDD]"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6B1E24]" />
                  <span className="truncate">{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export const PlaceOfBirthInput: React.FC<PlaceOfBirthInputProps> = (props) => {
  if (!props.mapsApiKey) {
    return (
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E655C]" />
        <input
          type="text"
          value={props.value}
          onChange={(e) => props.onChangeText(e.target.value)}
          placeholder={props.placeholder || 'City / Place of Birth (e.g. Jaipur, Rajasthan)'}
          className="w-full rounded-lg border border-[#E7DFCF] bg-white py-2 pl-9 pr-3 text-[13.5px] text-[#1A1A1A] outline-none focus:border-[#6B1E24]"
        />
      </div>
    );
  }
  return <AutocompleteInner {...props} />;
};
