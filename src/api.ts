const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')

export type GarmentType = 'shirt' | 'pants'
export type Garment = {
  id: string
  garment_type: GarmentType
  color: string | null
  pattern: string | null
  formality: string | null
  created_at: string
}
export type PairReview = { score: number; verdict: 'good' | 'okay' | 'poor'; explanation: string; suggested_outfit_name: string; image_data: string | null; image_mime_type: string | null; image_message: string | null }
export type Outfit = { id: string; name: string; created_at: string; shirt: Garment; pants: Garment; image_url: string | null; image_message: string | null }
export type CalendarDay = { calendar_date: string; outfit: Outfit; created_at: string; updated_at: string }
export type OOTDRecommendation = { date: string; outfit: Outfit | null }
export type SupportChatMessage = { role: 'user' | 'assistant'; content: string }
export type AuthResult = {
  user: { id: string; email: string | null }
  session: { access_token: string; refresh_token: string } | null
  email_confirmation_required: boolean
}

async function request<T>(path: string, token?: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const detail = body?.detail
    throw new Error(typeof detail === 'string' ? detail : `Request failed (${response.status})`)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

export const api = {
  auth: (mode: 'login' | 'signup', email: string, password: string) =>
    request<AuthResult>(`/auth/${mode}`, undefined, { method: 'POST', body: JSON.stringify({ email, password }) }),
  garments: (token: string) => request<Garment[]>('/wardrobe/garments', token),
  addGarment: (token: string, data: Pick<Garment, 'garment_type' | 'color' | 'pattern' | 'formality'>) =>
    request<Garment>('/wardrobe/garments', token, { method: 'POST', body: JSON.stringify(data) }),
  deleteGarment: (token: string, id: string) =>
    request<void>(`/wardrobe/garments/${id}`, token, { method: 'DELETE' }),
  review: (token: string, shirtId: string, pantsId: string, mannequin: 'female' | 'male', signal?: AbortSignal) =>
    request<PairReview>('/wardrobe/pairings/review', token, { method: 'POST', body: JSON.stringify({ shirt_id: shirtId, pants_id: pantsId, mannequin }), signal }),
  outfits: (token: string) => request<Outfit[]>('/wardrobe/outfits', token),
  saveOutfit: (token: string, shirtId: string, pantsId: string, name: string, imageData: string | null, imageMimeType: string | null) =>
    request<Outfit>('/wardrobe/outfits', token, { method: 'POST', body: JSON.stringify({ shirt_id: shirtId, pants_id: pantsId, name, image_data: imageData, image_mime_type: imageMimeType }) }),
  deleteOutfit: (token: string, id: string) =>
    request<void>(`/wardrobe/outfits/${id}`, token, { method: 'DELETE' }),
  calendar: (token: string, startDate: string, endDate: string) =>
    request<CalendarDay[]>(`/wardrobe/calendar?start_date=${startDate}&end_date=${endDate}`, token),
  assignCalendarDay: (token: string, calendarDate: string, outfitId: string) =>
    request<CalendarDay>(`/wardrobe/calendar/${calendarDate}`, token, { method: 'PUT', body: JSON.stringify({ outfit_id: outfitId }) }),
  removeCalendarDay: (token: string, calendarDate: string) =>
    request<void>(`/wardrobe/calendar/${calendarDate}`, token, { method: 'DELETE' }),
  recommendOOTD: (token: string, date: string, excludeOutfitId?: string) => {
    const params = new URLSearchParams({ date })
    if (excludeOutfitId) params.set('exclude_outfit_id', excludeOutfitId)
    return request<OOTDRecommendation>(`/wardrobe/ootd?${params}`, token)
  },
  markOOTDWorn: (token: string, outfitId: string, wornDate: string) =>
    request<void>('/wardrobe/ootd/wear', token, { method: 'POST', body: JSON.stringify({ outfit_id: outfitId, worn_date: wornDate }) }),
  supportChat: (token: string, messages: SupportChatMessage[]) =>
    request<{ answer: string }>('/wardrobe/support/chat', token, { method: 'POST', body: JSON.stringify({ messages }) }),
}
