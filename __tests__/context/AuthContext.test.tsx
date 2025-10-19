import React from 'react';
import { renderHook, act, waitFor } from '@testing-library/react-native';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { 
  createMockUser, 
  createMockSession, 
  createMockAuthError,
  createMockBusiness,
  createMockUserProfile 
} from '../utils/testHelpers';

// Import mocked supabase
import { supabase } from '@/lib/supabase';

// Get typed mock functions
const mockSupabaseAuth = supabase.auth as jest.Mocked<typeof supabase.auth>;

describe('AuthContext', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <AuthProvider>{children}</AuthProvider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Authentication Flow', () => {
    it('should initialize with loading state', () => {
      const { result } = renderHook(() => useAuth(), { wrapper });
      
      expect(result.current.loading).toBe(true);
      expect(result.current.user).toBe(null);
    });

    it('should handle successful signup', async () => {
      mockSupabaseAuth.signUp.mockResolvedValue({
        data: { user: null, session: null },
        error: null,
      });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        const response = await result.current.signUp('test@example.com', 'password123');
        expect(response.needsConfirmation).toBe(true);
      });

      expect(mockSupabaseAuth.signUp).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123',
      });
    });

    it('should handle signup OTP verification', async () => {
      const mockUser = createMockUser();
      const mockSession = createMockSession({ user: mockUser });

      mockSupabaseAuth.verifyOtp.mockResolvedValue({
        data: { 
          user: mockUser,
          session: mockSession
        },
        error: null,
      });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.verifySignUpCode('test@example.com', '123456');
      });

      expect(mockSupabaseAuth.verifyOtp).toHaveBeenCalledWith({
        email: 'test@example.com',
        token: '123456',
        type: 'signup',
      });
    });

    it('should handle successful signin', async () => {
      const mockUser = createMockUser();
      const mockSession = createMockSession({ user: mockUser });

      mockSupabaseAuth.signInWithPassword.mockResolvedValue({
        data: { 
          user: mockUser,
          session: mockSession
        },
        error: null,
      });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.signIn('test@example.com', 'password123');
      });

      expect(mockSupabaseAuth.signInWithPassword).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123',
      });
    });

    it('should handle signin errors', async () => {
      const errorMessage = 'Invalid credentials';
      mockSupabaseAuth.signInWithPassword.mockResolvedValue({
        data: { user: null, session: null },
        error: { message: errorMessage, name: 'AuthError', code: '400', status: 400 } as any,
      });

      const { result } = renderHook(() => useAuth(), { wrapper });

      try {
        await result.current.signIn('test@example.com', 'wrongpassword');
        // Si llega aquí, el error no se lanzó correctamente
        expect(true).toBe(false);
      } catch (error: any) {
        expect(error.message).toBe(errorMessage);
      }
    });
  });

  describe('Password Reset Flow', () => {
    it('should handle password reset request', async () => {
      mockSupabaseAuth.resetPasswordForEmail.mockResolvedValue({
        data: {},
        error: null,
      });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.requestPasswordReset('test@example.com');
      });

      expect(mockSupabaseAuth.resetPasswordForEmail).toHaveBeenCalledWith(
        'test@example.com',
        { redirectTo: undefined }
      );
    });

    it('should handle password reset verification', async () => {
      const mockUser = createMockUser();
      const mockSession = createMockSession({ user: mockUser });

      mockSupabaseAuth.verifyOtp.mockResolvedValue({
        data: { 
          user: mockUser,
          session: mockSession
        },
        error: null,
      });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.verifyPasswordResetCode('test@example.com', '123456');
      });

      expect(mockSupabaseAuth.verifyOtp).toHaveBeenCalledWith({
        email: 'test@example.com',
        token: '123456',
        type: 'recovery',
      });
    });

    it('should handle password update', async () => {
      const mockUser = createMockUser();

      mockSupabaseAuth.updateUser.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.updatePassword('newpassword123');
      });

      expect(mockSupabaseAuth.updateUser).toHaveBeenCalledWith({
        password: 'newpassword123',
      });
    });

    it('should validate password strength', async () => {
      const { result } = renderHook(() => useAuth(), { wrapper });

      await expect(act(async () => {
        await result.current.updatePassword('123');
      })).rejects.toThrow('La contraseña debe tener al menos 6 caracteres');
    });
  });

  describe('User Registration', () => {
    it('should complete business registration', async () => {
      const mockUser = createMockUser();
      const mockBusiness = createMockBusiness();

      // Mock getUser response
      mockSupabaseAuth.getUser.mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      // Mock database operations
      const mockFrom = supabase.from as jest.Mock;
      const mockChain = {
        insert: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        single: jest.fn().mockResolvedValue({
          data: mockBusiness,
          error: null,
        }),
      };
      mockFrom.mockReturnValue(mockChain);

      const { result } = renderHook(() => useAuth(), { wrapper });

      await act(async () => {
        await result.current.completeRegistration('John Doe', 'Test Business');
      });

      expect(mockFrom).toHaveBeenCalledWith('businesses');
      expect(mockChain.insert).toHaveBeenCalledWith([{
        name: 'Test Business',
        owner_id: 'user-id',
      }]);
    });
  });
});