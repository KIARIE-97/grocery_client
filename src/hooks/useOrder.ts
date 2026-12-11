import { createOrder, deleteOrder, generateDeliveryOtp, getOrder, getOrders, updateOrder, updateOrderStatus, verifyDeliveryOtp } from "@/api/order"
import { assignOrderToDriver } from "@/api/user"
import type { TCartOrder, TCreateOrder, TOrder } from "@/types/order.types"
import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from "@tanstack/react-query"

export const useOrders = (): UseQueryResult => {
  return useQuery({
    queryKey: ['orders'],
    queryFn: getOrders,
  })
}
export const useOrder = (id: string, pollPayment = false): UseQueryResult<TOrder, Error> => {
  return useQuery({
    queryKey: ['orders', id],
    queryFn: () => getOrder(id),
    enabled: !!id,
    refetchInterval: (query) => {
      const order = query.state.data
      return pollPayment && order?.payment_status === 'pending' ? 3000 : false
    },
  })
}
export const useCreateOrder = ()=> {
  const queryClient = useQueryClient()
  return useMutation<TCartOrder, Error, TCreateOrder>({
    mutationKey: ['createorder'],
    mutationFn: (orderData) => createOrder(orderData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'], exact: true })
    },
  })
}
export const useUpdateOrder = () => {
  const queryClient = useQueryClient()
  return useMutation<
    TOrder,
    Error,
    { order_id: string; delivery_schedule_at?: string; delivery_address_id?: string }
  >({
    mutationKey: ['updateorder'],
    mutationFn: (orderData) => updateOrder(orderData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'], exact: true })
    },
  })
}
export const useDeleteOrder = (): UseMutationResult<void, Error, string> => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: ['deleteorder'],
    mutationFn: deleteOrder,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'], exact: true })
    },
  })
}

export type OStatus = 'ACCEPTED' | 'PREPARING' | 'READY' | 'DELIVERED' | 'COMPLETED'

interface UpdateOrderStatusInput {
  orderId: string
  status: OStatus
}

export const useUpdateOrderStatus = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: ['update-order-status'],
    mutationFn: ({ orderId, status }: UpdateOrderStatusInput) =>
      updateOrderStatus(orderId, status),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['orders'], exact: true })
      queryClient.invalidateQueries({ queryKey: ['store-orders'] })
      // Optionally: Show a toast or notification to the user
      console.log('Order status updated:', data)
    },
  })
}
//driver orders
export const useAssignOrderToDriver = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: ['assign-order-to-driver'],
    mutationFn: ({
      orderId,
      driverId,
    }: {
      orderId: string
      driverId: number
    }) => assignOrderToDriver(orderId, driverId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'], exact: true })
    },
  })
}

export const useGenerateDeliveryOtp = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: ['generate-delivery-otp'],
    mutationFn: (orderId: string) => generateDeliveryOtp(orderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'], exact: true })
    },
  })
}
export const useVerifyDeliveryOtp = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: ['verify-delivery-otp'],
    mutationFn: ({ orderId, otp }: { orderId: string; otp: string }) =>
      verifyDeliveryOtp({ orderId, otp }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'], exact: true })
    },
  })
}
