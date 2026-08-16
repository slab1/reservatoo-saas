import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import Login from './Login';

// Mock useAuth with stable references to avoid infinite render loops
const mockLogin = jest.fn();
const mockNavigate = jest.fn();
const mockLocation = { search: '', state: null, pathname: '/login' };

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
  useLocation: () => mockLocation,
}));

jest.mock('@/hooks/use-auth', () => ({
  useAuth: () => ({
    login: mockLogin,
    session: null,
    user: null,
    isLoading: false,
    isUserDataLoading: false,
    setUser: jest.fn(),
    setSession: jest.fn(),
    signup: jest.fn(),
    logout: jest.fn(),
    resetPassword: jest.fn(),
    updatePassword: jest.fn(),
    updateUserProfile: jest.fn(),
  }),
}));

// Mock sonner toast
jest.mock('sonner', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

// Mock error tracker
jest.mock('@/utils/error-tracking', () => ({
  errorTracker: {
    captureError: jest.fn(),
  },
}));

// Mock SEO component
jest.mock('@/components/seo/SEO', () => ({
  SEO: () => null,
}));

// Mock lucide-react icons
jest.mock('lucide-react', () => {
  const React = require('react');
  return {
    Eye: () => React.createElement('span', { 'data-testid': 'eye-icon' }),
    EyeOff: () => React.createElement('span', { 'data-testid': 'eye-off-icon' }),
    Mail: () => React.createElement('span', { 'data-testid': 'mail-icon' }),
    Lock: () => React.createElement('span', { 'data-testid': 'lock-icon' }),
  };
});

// Mock Input component to properly forward all props
jest.mock('@/components/ui/input', () => {
  const React = require('react');
  return {
    Input: React.forwardRef((props: any, ref: any) =>
      React.createElement('input', { ...props, ref })
    ),
  };
});

// Mock Button component
jest.mock('@/components/ui/button', () => {
  const React = require('react');
  return {
    Button: React.forwardRef(({ children, onClick, disabled, type, ...props }: any, ref: any) =>
      React.createElement('button', { onClick, disabled, type, ref, ...props }, children)
    ),
  };
});

// Mock Card components
jest.mock('@/components/ui/card', () => {
  const React = require('react');
  return {
    Card: ({ children }: any) => React.createElement('div', null, children),
    CardContent: ({ children }: any) => React.createElement('div', null, children),
    CardDescription: ({ children }: any) => React.createElement('p', null, children),
    CardFooter: ({ children }: any) => React.createElement('div', null, children),
    CardHeader: ({ children }: any) => React.createElement('div', null, children),
    CardTitle: ({ children }: any) => React.createElement('h2', null, children),
  };
});

// Mock Alert components
jest.mock('@/components/ui/alert', () => {
  const React = require('react');
  return {
    Alert: ({ children, variant }: any) => React.createElement('div', { 'data-variant': variant }, children),
    AlertDescription: ({ children }: any) => React.createElement('div', null, children),
  };
});

// Hybrid mock for @/components/ui/form:
// - Form = real react-hook-form FormProvider (so useFormContext works inside)
// - FormField = real react-hook-form Controller (real value flow + validation)
// - FormLabel/FormControl/FormItem/FormMessage = lightweight shadcn-style
//   wrappers that keep label<->input association working in jsdom (the real
//   form.tsx uses Radix Slot, which would put the id on a wrapper div instead
//   of the input element, breaking getByLabelText).
jest.mock('@/components/ui/form', () => {
  const React = require('react');
  const { useContext, createContext } = React;
  const { Controller, FormProvider, useFormContext } = require('react-hook-form');

  const FieldContext = createContext(null);
  const ItemContext = createContext(null);

  const FormField = ({ name, control, render }: any) => {
    return React.createElement(
      FieldContext.Provider,
      { value: { name } },
      React.createElement(Controller, { name, control, render })
    );
  };

  const FormItem = ({ children, ...props }: any) => {
    const id = `form-item-${Math.random().toString(36).slice(2, 11)}`;
    return React.createElement(
      ItemContext.Provider,
      { value: { id } },
      React.createElement('div', { ...props }, children)
    );
  };

  const FormLabel = ({ children, htmlFor }: any) => {
    const fieldCtx = useContext(FieldContext);
    const itemCtx = useContext(ItemContext);
    // Use the item context id (same as what FormControl sets on the input)
    const labelHtmlFor = htmlFor || itemCtx?.id || fieldCtx?.name;
    return React.createElement('label', { htmlFor: labelHtmlFor }, children);
  };

  const FormControl = ({ children }: any) => {
    const itemCtx = useContext(ItemContext);
    const id = itemCtx?.id;

    // Recursively find and clone the Input component to add id
    const cloneWithId = (element: any): any => {
      if (!React.isValidElement(element)) return element;

      const childType = typeof element.type === 'string' ? element.type : element.type?.displayName || element.type?.name || (element.type?.$$typeof === Symbol.for('react.forward_ref') ? 'ForwardRef' : null);

      // Only add id to input elements, not buttons
      if (childType === 'input' || childType === 'Input' || childType === 'ForwardRef') {
        // Check if this is actually an input (not a button)
        const elementType = element.props?.type;
        if (elementType !== 'button' && elementType !== 'submit') {
          return React.cloneElement(element, { id });
        }
      }

      // Recursively process children
      if (element.props?.children) {
        const newChildren = React.Children.map(element.props.children, cloneWithId);
        return React.cloneElement(element, { children: newChildren });
      }

      return element;
    };

    return React.createElement('div', null, cloneWithId(children));
  };

  // Renders the real field error (from formState) when present, otherwise the
  // explicit children. Mirrors the real FormMessage behavior (body = error ? error.message : children).
  const FormMessage = ({ children }: any) => {
    const fieldCtx = useContext(FieldContext);
    const formCtx = useFormContext();
    const error = fieldCtx && formCtx
      ? formCtx.getFieldState(fieldCtx.name, formCtx.formState).error
      : undefined;
    if (error) {
      return React.createElement('div', null, String(error.message || error.type || ''));
    }
    return children ? React.createElement('div', null, children) : null;
  };

  return {
    Form: ({ children, ...formApi }: any) =>
      React.createElement(FormProvider, formApi, children),
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
  };
});

const renderWithRouter = (ui: React.ReactElement, initialEntries = ['/login']) => {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      {ui}
    </MemoryRouter>
  );
};

describe('Login Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render the login form with email and password fields', () => {
    renderWithRouter(<Login />);

    expect(screen.getByLabelText(/email/i, { selector: 'input' })).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i, { selector: 'input' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
  });

  it('should render the card title and description', () => {
    renderWithRouter(<Login />);

    // CardTitle renders as an h2; the submit button also says "Log in",
    // so scope to the heading role to avoid a multiple-match error.
    expect(screen.getByRole('heading', { name: /log in/i })).toBeInTheDocument();
    expect(screen.getByText(/enter your credentials to access your account/i)).toBeInTheDocument();
  });

  it('should show validation error for empty email', async () => {
    const user = userEvent.setup();
    renderWithRouter(<Login />);

    const submitButton = screen.getByRole('button', { name: /log in/i });
    await user.click(submitButton);

    expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();
  });

  it('should show validation error for invalid email', async () => {
    const user = userEvent.setup();
    renderWithRouter(<Login />);

    const emailInput = screen.getByLabelText(/email/i, { selector: 'input' });
    // NOTE: the page form has no noValidate, so jsdom's native constraint
    // validation would BLOCK submission entirely for 'invalid-email'
    // (submit event never fires -> RHF never validates). 'user@example'
    // passes the native type="email" check but fails zod's stricter
    // .email() rule (no TLD), so the real RHF/zod validation path runs.
    await user.type(emailInput, 'user@example');

    const submitButton = screen.getByRole('button', { name: /log in/i });
    await user.click(submitButton);

    expect(await screen.findByText(/please enter a valid email address/i)).toBeInTheDocument();
  });

  it('should show validation error for empty password', async () => {
    const user = userEvent.setup();
    renderWithRouter(<Login />);

    const emailInput = screen.getByLabelText(/email/i, { selector: 'input' });
    await user.type(emailInput, 'test@example.com');

    const submitButton = screen.getByRole('button', { name: /log in/i });
    await user.click(submitButton);

    expect(await screen.findByText(/password is required/i)).toBeInTheDocument();
  });

  it('should call login with correct credentials on valid form submission', async () => {
    const user = userEvent.setup();
    mockLogin.mockResolvedValueOnce(undefined);

    renderWithRouter(<Login />);

    const emailInput = screen.getByLabelText(/email/i, { selector: 'input' });
    const passwordInput = screen.getByLabelText(/password/i, { selector: 'input' });
    const submitButton = screen.getByRole('button', { name: /log in/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'password123');
    await user.click(submitButton);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'password123');
    });
  });

  it('should show error message when login fails', async () => {
    const user = userEvent.setup();
    const errorMessage = 'Invalid email or password. Please try again.';
    mockLogin.mockRejectedValueOnce(new Error(errorMessage));

    renderWithRouter(<Login />);

    const emailInput = screen.getByLabelText(/email/i, { selector: 'input' });
    const passwordInput = screen.getByLabelText(/password/i, { selector: 'input' });
    const submitButton = screen.getByRole('button', { name: /log in/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'wrongpassword');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });
  });

  it('should show generic error message when login fails with unknown error', async () => {
    const user = userEvent.setup();
    mockLogin.mockRejectedValueOnce(new Error('Some unexpected error'));

    renderWithRouter(<Login />);

    const emailInput = screen.getByLabelText(/email/i, { selector: 'input' });
    const passwordInput = screen.getByLabelText(/password/i, { selector: 'input' });
    const submitButton = screen.getByRole('button', { name: /log in/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'password123');
    await user.click(submitButton);

    await waitFor(() => {
      expect(screen.getByText('Some unexpected error')).toBeInTheDocument();
    });
  });

  it('should toggle password visibility', async () => {
    const user = userEvent.setup();
    renderWithRouter(<Login />);

    const passwordInput = screen.getByLabelText(/password/i, { selector: 'input' });
    const toggleButton = screen.getByRole('button', { name: /show password/i });

    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(toggleButton);

    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(toggleButton);

    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('should show "Logging in..." text while submitting', async () => {
    const user = userEvent.setup();
    let resolveLogin: (value: void) => void;
    const loginPromise = new Promise<void>((resolve) => {
      resolveLogin = resolve;
    });
    mockLogin.mockReturnValueOnce(loginPromise);

    renderWithRouter(<Login />);

    const emailInput = screen.getByLabelText(/email/i, { selector: 'input' });
    const passwordInput = screen.getByLabelText(/password/i, { selector: 'input' });
    const submitButton = screen.getByRole('button', { name: /log in/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'password123');
    await user.click(submitButton);

    expect(screen.getByText(/logging in\.\.\./i)).toBeInTheDocument();

    resolveLogin!();
    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalled();
    });
  });

  it('should have a link to the signup page', () => {
    renderWithRouter(<Login />);

    const signupLink = screen.getByRole('link', { name: /sign up/i });
    expect(signupLink).toBeInTheDocument();
    expect(signupLink).toHaveAttribute('href', '/signup');
  });

  it('should have a link to the forgot password page', () => {
    renderWithRouter(<Login />);

    const forgotPasswordLink = screen.getByRole('link', { name: /forgot password\?/i });
    expect(forgotPasswordLink).toBeInTheDocument();
    expect(forgotPasswordLink).toHaveAttribute('href', '/forgot-password');
  });

  it('should disable form inputs while loading', async () => {
    const user = userEvent.setup();
    let resolveLogin: (value: void) => void;
    const loginPromise = new Promise<void>((resolve) => {
      resolveLogin = resolve;
    });
    mockLogin.mockReturnValueOnce(loginPromise);

    renderWithRouter(<Login />);

    const emailInput = screen.getByLabelText(/email/i, { selector: 'input' });
    const passwordInput = screen.getByLabelText(/password/i, { selector: 'input' });
    const submitButton = screen.getByRole('button', { name: /log in/i });

    await user.type(emailInput, 'test@example.com');
    await user.type(passwordInput, 'password123');
    await user.click(submitButton);

    expect(emailInput).toBeDisabled();
    expect(passwordInput).toBeDisabled();
    expect(submitButton).toBeDisabled();

    resolveLogin!();
    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalled();
    });
  });
});
