const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()

export const url = (configuredApiUrl || 'http://localhost:8000').replace(/\/+$/, '')
