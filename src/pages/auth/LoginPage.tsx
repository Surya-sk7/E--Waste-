import React, { useState } from 'react';
import { ArrowRight, KeyRound, Shield } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { UserRole } from '../../types';
import { getDashboardPathForRole, ROLE_LABELS } from '../../utils/roleRouting';
import { EMAIL_REGEX } from '../../utils/validators';

interface LoginFormValues {
  email: string;
  password: string;
  role: UserRole;
}

const ROLE_OPTIONS: Array<{ label: string; value: UserRole }> = [
  { label: 'Individual User', value: 'individual' },
  { label: 'Business Account', value: 'business' },
  { label: 'Authorized Recycler', value: 'recycler' },
  { label: 'Collection Partner', value: 'collector' },
  { label: 'Platform Admin', value: 'admin' },
];

export const LoginPage: React.FC = () => {
  const { login, loginAsDemoRole } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);

  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    defaultValues: {
      email: 'maya.lin@ecoexchange.ai',
      password: 'password123',
      role: 'individual',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitting(true);
    try {
      const loggedInUser = await login(values);
      showToast({
        title: `Welcome back, ${loggedInUser.name}`,
        description: `Signed in as ${ROLE_LABELS[loggedInUser.role]}.`,
        variant: 'success',
      });
      navigate(fromPath || getDashboardPathForRole(loggedInUser.role), { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemoLogin = async (role: UserRole) => {
    setSubmitting(true);
    try {
      const demoUser = await loginAsDemoRole(role);
      showToast({
        title: `Demo session active`,
        description: `Switched to ${ROLE_LABELS[role]} (${demoUser.name}).`,
        variant: 'success',
      });
      navigate(getDashboardPathForRole(role), { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="eco-card p-6 sm:p-8">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#14532D]">
          <KeyRound className="h-3.5 w-3.5 text-[#16A34A]" />
          Portal Access
        </span>
        <h1 className="mt-3 text-2xl font-bold text-[#1E293B]">Sign in to EcoExchange AI</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Access your role-specific dashboard for listings, offers, pickups, or governance.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <FormInput
          label="Email Address"
          type="email"
          required
          error={errors.email?.message}
          {...register('email', {
            required: 'Email is required',
            pattern: { value: EMAIL_REGEX, message: 'Enter a valid email address' },
          })}
        />

        <FormInput
          label="Password"
          type="password"
          required
          error={errors.password?.message}
          {...register('password', {
            required: 'Password is required',
            minLength: { value: 6, message: 'Minimum 6 characters' },
          })}
        />

        <SelectInput
          label="Account Role"
          options={ROLE_OPTIONS}
          {...register('role')}
        />

        <div className="flex items-center justify-between text-xs">
          <Link to="/verify-otp" className="font-medium text-[#64748B] hover:text-[#14532D]">
            Verify OTP Code
          </Link>
          <Link
            to="/forgot-password"
            className="font-semibold text-[#16A34A] hover:text-[#14532D]"
          >
            Forgot password?
          </Link>
        </div>

        <button type="submit" disabled={submitting} className="eco-btn-primary w-full">
          Sign In
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-6 border-t border-[#E2E8F0] pt-5">
        <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
          <Shield className="h-3.5 w-3.5 text-[#16A34A]" />
          Instant Role Demo Sign-In
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ROLE_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={submitting}
              onClick={() => handleQuickDemoLogin(option.value)}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-2 text-xs font-semibold text-[#1E293B] transition-colors hover:border-[#16A34A] hover:bg-[#F0FDF4] hover:text-[#14532D]"
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-[#64748B]">
        New to EcoExchange AI?{' '}
        <Link to="/register" className="font-semibold text-[#14532D] hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
};
