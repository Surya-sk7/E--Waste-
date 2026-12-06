import React, { useState } from 'react';
import { MailCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { FormInput } from '../../components/forms/FormInput';
import { useToast } from '../../hooks/useToast';
import { authService } from '../../services/authService';

interface ForgotPasswordValues {
  email: string;
}

export const ForgotPasswordPage: React.FC = () => {
  const { showToast } = useToast();
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordValues>();

  const onSubmit = async (values: ForgotPasswordValues) => {
    await authService.requestPasswordReset(values.email);
    setSubmittedEmail(values.email);
    showToast({
      title: 'Reset instructions sent',
      description: `Check ${values.email} for your 6-digit verification code.`,
      variant: 'success',
    });
  };

  return (
    <div className="eco-card p-6 sm:p-8">
      <h1 className="text-2xl font-bold text-[#1E293B]">Reset your password</h1>
      <p className="mt-1 text-sm text-[#64748B]">
        Enter your registered email address and we will send a one-time recovery code.
      </p>

      {submittedEmail ? (
        <div className="mt-6 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 text-sm text-[#14532D]">
          <div className="flex items-center gap-2 font-semibold">
            <MailCheck className="h-5 w-5 text-[#16A34A]" />
            Verification code dispatched
          </div>
          <p className="mt-2 text-xs text-[#64748B]">
            We sent a 6-digit OTP to <span className="font-semibold">{submittedEmail}</span>.
          </p>
          <div className="mt-4 flex gap-3">
            <Link to="/verify-otp" className="eco-btn-primary text-xs">
              Enter OTP Code
            </Link>
            <Link to="/login" className="eco-btn-outline text-xs">
              Back to Login
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <FormInput
            label="Email Address"
            type="email"
            placeholder="name@company.com"
            required
            error={errors.email?.message}
            {...register('email', { required: 'Email is required' })}
          />
          <button type="submit" className="eco-btn-primary w-full">
            Send Verification Code
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-[#64748B]">
        Remembered your password?{' '}
        <Link to="/login" className="font-semibold text-[#14532D] hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  );
};
