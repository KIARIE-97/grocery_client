import type { TOrder } from "./order.types"
import type { TProduct } from "./product.types"
import type { TUserData } from "./user.types"
import type { TLocation } from "./location.types"

export enum SStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
}

export type TStore = {
  id: string | undefined
  store_name: string
  location: string | (TLocation & { latitude?: number | string; longitude?: number | string })
  is_verified: boolean
  status: SStatus
  opening_time: string
  user: TUserData
  closing_time: string
  description: string
  shop_image: string
  products: TProduct[]
  orders: TOrder[]
}

export const formatStoreLocation = (location?: TStore['location'] | null) =>
  typeof location === 'string'
    ? location
    : [location?.addressLine1, location?.city, location?.state, location?.country]
        .filter(Boolean)
        .join(', ')

export type TStoreForm = {
  store_name: string
  shop_image: string
  location: string
  is_verified: boolean
  user: number
}
