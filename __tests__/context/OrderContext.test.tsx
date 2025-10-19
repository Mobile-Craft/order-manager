import React from 'react';
import { renderHook, act } from '@testing-library/react-native';
import { OrderProvider, useOrders } from '@/context/OrderContext';
import { AuthProvider } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { createMockOrder, createMockUser, createMockUserProfile, createMockBusiness } from '../utils/testHelpers';

// Mock the useAuth hook
jest.mock('@/context/AuthContext', () => ({
  ...jest.requireActual('@/context/AuthContext'),
  useAuth: () => ({
    user: {
      id: 'user-id',
      email: 'test@example.com',
      business: createMockBusiness(),
      profile: createMockUserProfile(),
    },
  }),
}));

const mockSupabase = supabase as jest.Mocked<typeof supabase>;

describe('OrderContext', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <AuthProvider>
      <OrderProvider>{children}</OrderProvider>
    </AuthProvider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup mocks for this test
    const mockFrom = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          order: jest.fn().mockReturnValue({
            limit: jest.fn().mockResolvedValue({ data: [], error: null }),
          }),
        }),
        insert: jest.fn().mockResolvedValue({ data: null, error: null }),
        update: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({ data: null, error: null }),
        }),
      }),
      neq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: null, error: null }),
    });

    const mockChannel = {
      on: jest.fn().mockReturnThis(),
      subscribe: jest.fn(),
    } as any;
    
    // Mock supabase methods directly
    (mockSupabase.from as jest.Mock) = mockFrom;
    (mockSupabase.channel as jest.Mock) = jest.fn().mockReturnValue(mockChannel);
  });

  describe('Order Management', () => {
    it('should initialize with loading state', () => {
      const { result } = renderHook(() => useOrders(), { wrapper });
      
      expect(result.current.isLoading).toBe(true);
      expect(result.current.orders).toEqual([]);
    });

    it('should load orders successfully', async () => {
      const mockOrders = [
        createMockOrder({ id: '1', status: 'Pendiente' }),
        createMockOrder({ id: '2', status: 'En proceso' }),
      ];

      const mockFrom = supabase.from as jest.Mock;
      mockFrom.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValue({ data: mockOrders, error: null }),
      });

      const { result } = renderHook(() => useOrders(), { wrapper });

      await act(async () => {
        // Wait for useEffect to complete
        await new Promise(resolve => setTimeout(resolve, 0));
      });

      expect(result.current.orders).toHaveLength(2);
      expect(result.current.isLoading).toBe(false);
    });

    it('should create new order successfully', async () => {
      const mockOrder = createMockOrder();
      const orderItems = [
        { id: 'item-1', name: 'Test Item', price: 25, quantity: 2 }
      ];

      const mockFrom = supabase.from as jest.Mock;
      const mockChain = {
        insert: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: mockOrder, error: null }),
      };
      mockFrom.mockReturnValue(mockChain);

      const { result } = renderHook(() => useOrders(), { wrapper });

      await act(async () => {
        await result.current.addOrder('Test Customer', orderItems);
      });

      expect(mockChain.insert).toHaveBeenCalledWith([{
        order_code: expect.stringMatching(/^ORD-/),
        customer_name: 'Test Customer',
        items: orderItems,
        total: 50, // 25 * 2
        status: 'Pendiente',
        business_id: 'business-id',
      }]);
    });

    it('should update order status', async () => {
      const mockOrder = createMockOrder({ status: 'En proceso' });

      const mockFrom = supabase.from as jest.Mock;
      const mockChain = {
        update: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: mockOrder, error: null }),
      };
      mockFrom.mockReturnValue(mockChain);

      const { result } = renderHook(() => useOrders(), { wrapper });

      await act(async () => {
        await result.current.updateOrderStatus('order-id', 'En proceso');
      });

      expect(mockChain.update).toHaveBeenCalledWith({
        status: 'En proceso',
        updated_at: expect.any(String),
      });
      expect(mockChain.eq).toHaveBeenCalledWith('id', 'order-id');
    });

    it('should complete order with payment', async () => {
      const completedOrder = createMockOrder({ 
        status: 'Entregada',
        payment_method: 'Efectivo',
        delivered_at: expect.any(String)
      });

      const mockFrom = supabase.from as jest.Mock;
      const mockChain = {
        update: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ data: completedOrder, error: null }),
      };
      mockFrom.mockReturnValue(mockChain);

      const { result } = renderHook(() => useOrders(), { wrapper });

      await act(async () => {
        await result.current.completeOrder('order-id', 'Efectivo');
      });

      expect(mockChain.update).toHaveBeenCalledWith({
        status: 'Entregada',
        payment_method: 'Efectivo',
        delivered_at: expect.any(String),
        updated_at: expect.any(String),
      });
    });

    it('should handle order creation errors', async () => {
      const mockFrom = supabase.from as jest.Mock;
      const mockChain = {
        insert: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({ 
          data: null, 
          error: { message: 'Database error' } 
        }),
      };
      mockFrom.mockReturnValue(mockChain);

      const { result } = renderHook(() => useOrders(), { wrapper });

      await expect(act(async () => {
        await result.current.addOrder('Test Customer', []);
      })).rejects.toThrow('Database error');
    });
  });

  describe('Sales Data', () => {
    it('should calculate sales data correctly', () => {
      const deliveredOrders = [
        createMockOrder({ 
          total: 100, 
          status: 'Entregada',
          delivered_at: '2023-01-01T12:00:00Z'
        }),
        createMockOrder({ 
          total: 150, 
          status: 'Entregada',
          delivered_at: '2023-01-01T14:00:00Z'
        }),
      ];

      // Mock the delivered orders
      const mockFrom = supabase.from as jest.Mock;
      mockFrom.mockReturnValue({
        select: jest.fn().mockReturnThis(),
        eq: jest.fn().mockReturnThis(),
        neq: jest.fn().mockReturnThis(),
        order: jest.fn().mockResolvedValueOnce({ data: [], error: null })
          .mockResolvedValueOnce({ data: deliveredOrders, error: null }),
      });

      const { result } = renderHook(() => useOrders(), { wrapper });

      act(() => {
        const salesData = result.current.getSalesData();
        
        expect(salesData.totalRevenue).toBe(250);
        expect(salesData.totalOrders).toBe(2);
        expect(salesData.cashTotal).toBe(0);
        expect(salesData.transferTotal).toBe(0);
      });
    });

    it('should handle empty sales data', () => {
      const { result } = renderHook(() => useOrders(), { wrapper });

      act(() => {
        const salesData = result.current.getSalesData();
        
        expect(salesData.totalRevenue).toBe(0);
        expect(salesData.totalOrders).toBe(0);
        expect(salesData.cashTotal).toBe(0);
      });
    });
  });

  describe('Real-time Updates', () => {
    it('should set up real-time subscription', () => {
      renderHook(() => useOrders(), { wrapper });

      expect(mockSupabase.channel).toHaveBeenCalledWith('orders_changes');
    });

    it('should handle real-time order updates', () => {
      const mockChannel = {
        on: jest.fn().mockReturnThis(),
        subscribe: jest.fn(),
      } as any;
      mockSupabase.channel.mockReturnValue(mockChannel);

      renderHook(() => useOrders(), { wrapper });

      expect(mockChannel.on).toHaveBeenCalledWith(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'orders',
        },
        expect.any(Function)
      );
    });
  });
});