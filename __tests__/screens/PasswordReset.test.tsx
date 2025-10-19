import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';
import { Alert, View } from 'react-native';
import ForgotPasswordScreen from '@/screens/auth/ForgotPasswordScreen';
import PasswordResetVerificationScreen from '@/screens/auth/PasswordResetVerificationScreen';
import NewPasswordScreen from '@/screens/auth/NewPasswordScreen';

jest.mock('react-native/Libraries/Components/ScrollView/ScrollView', () => {
  const MockScrollView = jest.requireActual(
    'react-native/Libraries/Components/ScrollView/ScrollView'
  );
  return (props: any) => <MockScrollView {...props} />;
});

// Mock Alert
jest.spyOn(Alert, 'alert');

// Mock the useAuth hook
const mockRequestPasswordReset = jest.fn();
const mockVerifyPasswordResetCode = jest.fn();
const mockUpdatePassword = jest.fn();
const mockSignOut = jest.fn();

jest.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    requestPasswordReset: mockRequestPasswordReset,
    verifyPasswordResetCode: mockVerifyPasswordResetCode,
    updatePassword: mockUpdatePassword,
    signOut: mockSignOut,
  }),
}));

describe('Password Reset Flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('ForgotPasswordScreen', () => {
    const mockOnNavigateBack = jest.fn();
    const mockOnNavigateToVerification = jest.fn();

    const renderScreen = () => 
      render(
        <ForgotPasswordScreen 
          onNavigateBack={mockOnNavigateBack}
          onNavigateToVerification={mockOnNavigateToVerification}
        />
      );

    it('renders forgot password form correctly', () => {
      const { getByText, getByPlaceholderText } = renderScreen();

      expect(getByText('¿Olvidaste tu contraseña?')).toBeTruthy();
      expect(getByPlaceholderText('ejemplo@correo.com')).toBeTruthy();
      expect(getByText('Enviar código de verificación')).toBeTruthy();
    });

    it('validates email input', async () => {
      const { getByText } = renderScreen();

      const sendButton = getByText('Enviar código de verificación');
      fireEvent.press(sendButton);

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith('Error', 'Por favor ingresa tu correo electrónico');
      });
    });

    it('validates email format', async () => {
      const { getByText, getByPlaceholderText } = renderScreen();

      const emailInput = getByPlaceholderText('ejemplo@correo.com');
      fireEvent.changeText(emailInput, 'invalid-email');

      const sendButton = getByText('Enviar código de verificación');
      fireEvent.press(sendButton);

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith('Error', 'Por favor ingresa un correo electrónico válido');
      });
    });

    it('requests password reset successfully', async () => {
      mockRequestPasswordReset.mockResolvedValue(undefined);

      const { getByText, getByPlaceholderText } = renderScreen();

      const emailInput = getByPlaceholderText('ejemplo@correo.com');
      fireEvent.changeText(emailInput, 'test@example.com');

      const sendButton = getByText('Enviar código de verificación');
      fireEvent.press(sendButton);

      await waitFor(() => {
        expect(mockRequestPasswordReset).toHaveBeenCalledWith('test@example.com');
      });

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith(
          '✉️ Código Enviado',
          expect.any(String),
          expect.any(Array)
        );
      });
    });

    it('handles password reset request errors', async () => {
      mockRequestPasswordReset.mockRejectedValue(new Error('User not found'));

      const { getByText, getByPlaceholderText } = renderScreen();

      const emailInput = getByPlaceholderText('ejemplo@correo.com');
      fireEvent.changeText(emailInput, 'nonexistent@example.com');

      const sendButton = getByText('Enviar código de verificación');
      fireEvent.press(sendButton);

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith('Solicitud Procesada', expect.any(String));
      });
    });
  });

  describe('PasswordResetVerificationScreen', () => {
    const mockOnNavigateBack = jest.fn();
    const mockOnNavigateToNewPassword = jest.fn();

    const renderScreen = () => 
      render(
        <PasswordResetVerificationScreen 
          email="test@example.com"
          onNavigateBack={mockOnNavigateBack}
          onNavigateToNewPassword={mockOnNavigateToNewPassword}
        />
      );

    it('renders verification form correctly', () => {
      const { getByText } = renderScreen();

      expect(getByText('Verifica tu identidad')).toBeTruthy();
      expect(getByText('test@example.com')).toBeTruthy();
      expect(getByText('Ingresa el código de verificación')).toBeTruthy();
    });

    it('verifies reset code successfully', async () => {
      mockVerifyPasswordResetCode.mockResolvedValue({ user: { id: 'user-id' } });

      const { findByTestId } = render(
        <PasswordResetVerificationScreen 
          email="test@example.com"
          onNavigateBack={mockOnNavigateBack}
          onNavigateToNewPassword={mockOnNavigateToNewPassword}
        />
      );

      const codeToEnter = '123456';
      for (let i = 0; i < codeToEnter.length; i++) {
        const input = await findByTestId(`code-input-${i}`);
        fireEvent.changeText(input, codeToEnter[i]);
      }
      
      await waitFor(() => {
        expect(mockVerifyPasswordResetCode).toHaveBeenCalledWith('test@example.com', '123456');
      });

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith(
          '✅ Código Verificado',
          expect.any(String),
          expect.any(Array)
        );
      });
    });

    it('handles invalid verification code', async () => {
      mockVerifyPasswordResetCode.mockRejectedValue(new Error('Invalid code'));

      const { findByTestId } = render(
        <PasswordResetVerificationScreen 
          email="test@example.com"
          onNavigateBack={mockOnNavigateBack}
          onNavigateToNewPassword={mockOnNavigateToNewPassword}
        />
      );

      const codeToEnter = '000000';
      for (let i = 0; i < codeToEnter.length; i++) {
        const input = await findByTestId(`code-input-${i}`);
        fireEvent.changeText(input, codeToEnter[i]);
      }
      
      await waitFor(() => {
        expect(mockVerifyPasswordResetCode).toHaveBeenCalledWith('test@example.com', '000000');
      });

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith('❌ Error de Verificación', expect.any(String));
      });
    });

    it('allows resending verification code', async () => {
      jest.useFakeTimers();
      mockRequestPasswordReset.mockResolvedValue(undefined);

      const { getByText, findByText } = renderScreen();

      expect(getByText(/Reenviar en \d+s/)).toBeTruthy();

      // Fast-forward time until the resend button is enabled
      act(() => {
        jest.advanceTimersByTime(60000);
      });

      const resendButton = await findByText('Reenviar código');
      fireEvent.press(resendButton);

      await waitFor(() => {
        expect(mockRequestPasswordReset).toHaveBeenCalledWith('test@example.com');
      });

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith('✉️ Código Reenviado', expect.any(String));
      });

      jest.useRealTimers();
    });
  });

  describe('NewPasswordScreen', () => {
    const mockOnNavigateBack = jest.fn();
    const mockOnPasswordChanged = jest.fn();

    const renderScreen = () => 
      render(
        <NewPasswordScreen 
          onNavigateBack={mockOnNavigateBack}
          onPasswordChanged={mockOnPasswordChanged}
        />
      );

    it('renders new password form correctly', () => {
      const { getByText, getByPlaceholderText } = renderScreen();

      expect(getByText('Nueva Contraseña')).toBeTruthy();
      expect(getByPlaceholderText('Ingresa tu nueva contraseña')).toBeTruthy();
      expect(getByPlaceholderText('Confirma tu nueva contraseña')).toBeTruthy();
    });

    it('validates password requirements', async () => {
      const { getByText, getByPlaceholderText } = renderScreen();

      const passwordInput = getByPlaceholderText('Ingresa tu nueva contraseña');
      fireEvent.changeText(passwordInput, 'weak');

      await waitFor(() => {
        expect(getByText('Al menos 8 caracteres')).toBeTruthy();
      });
    });

    it('validates password confirmation', async () => {
      const { getByText, getByPlaceholderText } = renderScreen();

      const passwordInput = getByPlaceholderText('Ingresa tu nueva contraseña');
      const confirmInput = getByPlaceholderText('Confirma tu nueva contraseña');

      fireEvent.changeText(passwordInput, 'SecurePass123');
      fireEvent.changeText(confirmInput, 'DifferentPass123');

      await waitFor(() => {
        expect(getByText('Las contraseñas coinciden')).toBeTruthy();
      });
    });

    it('updates password successfully', async () => {
      mockUpdatePassword.mockResolvedValue(undefined);
      mockSignOut.mockResolvedValue(undefined);

      const { getByText, getByPlaceholderText } = renderScreen();

      const passwordInput = getByPlaceholderText('Ingresa tu nueva contraseña');
      const confirmInput = getByPlaceholderText('Confirma tu nueva contraseña');
      
      fireEvent.changeText(passwordInput, 'SecurePass123');
      fireEvent.changeText(confirmInput, 'SecurePass123');

      const updateButton = getByText('Actualizar Contraseña');
      fireEvent.press(updateButton);

      await waitFor(() => {
        expect(mockUpdatePassword).toHaveBeenCalledWith('SecurePass123');
      });

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith(
          '🎉 Contraseña Actualizada',
          expect.any(String),
          expect.any(Array)
        );
      });
    });

    it('handles password update errors', async () => {
      mockUpdatePassword.mockRejectedValue(new Error('Password too weak'));

      const { getByText, getByPlaceholderText } = renderScreen();

      const passwordInput = getByPlaceholderText('Ingresa tu nueva contraseña');
      const confirmInput = getByPlaceholderText('Confirma tu nueva contraseña');
      
      fireEvent.changeText(passwordInput, 'SecurePass123');
      fireEvent.changeText(confirmInput, 'SecurePass123');

      const updateButton = getByText('Actualizar Contraseña');
      fireEvent.press(updateButton);

      await waitFor(() => {
        expect(Alert.alert).toHaveBeenCalledWith('Error', 'La contraseña es muy débil. Intenta con una más segura.');
      });
    });

    it('toggles password visibility', async () => {
      const { getByPlaceholderText, findAllByTestId } = renderScreen();

      const passwordInput = getByPlaceholderText('Ingresa tu nueva contraseña');
      const eyeButtons = await findAllByTestId('eye-button');
      const passwordToggleButton = eyeButtons[0];

      expect(passwordInput.props.secureTextEntry).toBe(true);

      fireEvent.press(passwordToggleButton);

      await waitFor(() => {
        expect(passwordInput.props.secureTextEntry).toBe(false);
      });
    });
  });
});