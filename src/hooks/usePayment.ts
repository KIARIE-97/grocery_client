import { createCashPayment, createPayment, getPaymentsByUser, markCashReceived } from '@/api/payment'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export const useCreatePayment = () => {
  const queryClient = useQueryClient()
  return useMutation<any, Error, { orderId: string; phone_number: string; amount?: number; paymentMethod?: string }>({
    mutationKey: ['createpayment'],
    mutationFn: ({ orderId, phone_number }) => {
      return createPayment(orderId, { phone_number });
    },
    onSuccess: (data) => {
      console.log('Product created successfully', data)
      queryClient.invalidateQueries({ queryKey: ['payments'], exact: true })
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })
}

export const useCreateCashPayment = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createCashPayment,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  })
}

export const useMarkCashReceived = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: markCashReceived,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      queryClient.invalidateQueries({ queryKey: ['payments'] })
    },
  })
}

export const usePaymentsByUser = (userId: number) => {
  return useQuery({
    queryKey: ['payments', userId],
    queryFn: () => getPaymentsByUser(userId),
    enabled: !!userId,
  })
}
