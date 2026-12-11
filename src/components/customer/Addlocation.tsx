import { useEffect, useState, type FormEvent } from 'react'
import { useCreateLocation } from '@/hooks/useLocation'

type LocationFormProps = {
  onSuccess?: () => void
  onCancel?: () => void
}

type PlaceSuggestion = {
  label: string
  country: string
  city: string
  state: string
  postalCode: string
}

type OrsFeature = {
  properties?: {
    label?: string
    country?: string
    region?: string
    county?: string
    locality?: string
    localadmin?: string
    postalcode?: string
    context?: {
      country?: { name?: string }
      region?: { name?: string }
      county?: { name?: string }
      locality?: { name?: string }
      postcode?: { name?: string }
    }
  }
}

export const LocationForm = ({ onSuccess, onCancel }: LocationFormProps) => {
  const { mutate, isPending, error: saveError } = useCreateLocation()
  const [label, setLabel] = useState('')
  const [addressQuery, setAddressQuery] = useState('')
  const [postalCode, setPostalCode] = useState('')
  const [selectedPlace, setSelectedPlace] = useState<PlaceSuggestion | null>(null)
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState('')

  const apiKey = import.meta.env.VITE_OPENROUTE_API_KEY as string | undefined

  useEffect(() => {
    const query = addressQuery.trim()
    if (!apiKey || query.length < 3 || selectedPlace?.label === query) {
      setSuggestions([])
      setIsSearching(false)
      return
    }

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setIsSearching(true)
      setSearchError('')
      try {
        const endpoint =
          'https://api.openrouteservice.org/geocode/autocomplete?api_key=' +
          encodeURIComponent(apiKey) +
          '&text=' +
          encodeURIComponent(query) +
          '&size=6'
        const response = await fetch(endpoint, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })
        if (!response.ok) {
          throw new Error('Map search failed (' + response.status + ').')
        }

        const data = (await response.json()) as { features?: OrsFeature[] }
        const places = (data.features ?? [])
          .map((feature) => {
            const properties = feature.properties ?? {}
            const context = properties.context ?? {}
            const country = properties.country ?? context.country?.name ?? ''
            const region = properties.region ?? context.region?.name ?? ''
            const city =
              properties.locality ??
              properties.localadmin ??
              context.locality?.name ??
              properties.county ??
              context.county?.name ??
              ''
            return {
              label: properties.label ?? '',
              country,
              city,
              state: region || city || country,
              postalCode:
                properties.postalcode ?? context.postcode?.name ?? '',
            }
          })
          .filter((place) => place.label && place.country)

        setSuggestions(places)
      } catch (error) {
        if (!controller.signal.aborted) {
          setSearchError(
            error instanceof Error ? error.message : 'Could not search map locations.',
          )
          setSuggestions([])
        }
      } finally {
        if (!controller.signal.aborted) setIsSearching(false)
      }
    }, 300)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [addressQuery, apiKey, selectedPlace])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedPlace) {
      setSearchError('Choose an address from the map suggestions before saving.')
      return
    }
    if (!label.trim() || !postalCode.trim()) {
      setSearchError('Enter an address label and postal code.')
      return
    }

    setSearchError('')
    mutate(
      {
        label: label.trim(),
        addressLine1: selectedPlace.label,
        city: selectedPlace.city || selectedPlace.state,
        state: selectedPlace.state,
        postalCode: postalCode.trim(),
        country: selectedPlace.country,
      },
      { onSuccess },
    )
  }

  const selectPlace = (place: PlaceSuggestion) => {
    setSelectedPlace(place)
    setAddressQuery(place.label)
    setPostalCode(place.postalCode)
    setSuggestions([])
    setSearchError('')
  }

  return (
    <form
      className="max-w-xl mx-auto p-6 bg-white shadow rounded space-y-4"
      onSubmit={handleSubmit}
    >
      <h2 className="text-xl font-semibold">Add delivery address</h2>

      <label className="block">
        <span className="block font-medium">Address label</span>
        <input
          className="mt-1 w-full border rounded px-3 py-2"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="Home, Work"
          required
        />
      </label>

      <label className="block relative">
        <span className="block font-medium">Search for an address</span>
        <input
          className="mt-1 w-full border rounded px-3 py-2"
          value={addressQuery}
          onChange={(event) => {
            setAddressQuery(event.target.value)
            setSelectedPlace(null)
            setSearchError('')
          }}
          placeholder="Type a street, area, or landmark"
          autoComplete="off"
          required
        />
        {isSearching && (
          <span className="text-sm text-gray-500">Searching map...</span>
        )}
        {suggestions.length > 0 && (
          <ul
            className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded border bg-white shadow"
            role="listbox"
            aria-label="Map address suggestions"
          >
            {suggestions.map((place) => (
              <li key={place.label}>
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left hover:bg-gray-100"
                  onClick={() => selectPlace(place)}
                >
                  {place.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </label>

      {selectedPlace && (
        <div className="grid grid-cols-2 gap-3 rounded bg-gray-50 p-3 text-sm">
          <p><span className="font-medium">City:</span> {selectedPlace.city || '—'}</p>
          <p><span className="font-medium">Region:</span> {selectedPlace.state || '—'}</p>
          <p className="col-span-2"><span className="font-medium">Country:</span> {selectedPlace.country}</p>
        </div>
      )}

      <label className="block">
        <span className="block font-medium">Postal code</span>
        <input
          className="mt-1 w-full border rounded px-3 py-2"
          value={postalCode}
          onChange={(event) => setPostalCode(event.target.value)}
          required
        />
      </label>

      {!apiKey && (
        <p className="text-sm text-red-600">
          Map search is not configured. Set VITE_OPENROUTE_API_KEY in the frontend environment.
        </p>
      )}
      {searchError && <p className="text-sm text-red-600">{searchError}</p>}
      {saveError && (
        <p className="text-sm text-red-600">
          Could not save address: {saveError.message}
        </p>
      )}

      <div className="flex justify-between">
        <button
          type="button"
          onClick={onCancel}
          className="rounded bg-gray-300 px-4 py-2 text-gray-800 hover:bg-gray-400"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isPending || isSearching || !selectedPlace}
          className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {isPending ? 'Saving...' : 'Save address'}
        </button>
      </div>
    </form>
  )
}