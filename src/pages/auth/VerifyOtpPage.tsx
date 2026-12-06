import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { FormInput } from '../../components/forms/FormInput';
import { useToast } from '../../hooks/useToast';
import { authService } from '../../services/authService';

interface OtpFormValues {
  otp: string;
}

export const VerifyOtpPage: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OtpFormValues>();

  const onSubmit = async (values: OtpFormValues) => {
    const result = await authService.verifyOtp(values.otp);
    if (result.verified) {
      showToast({
        title: 'OTP verified',
        description: 'Your account verification succeeded. You may now sign in.',
        variant: 'success',
      });
      navigate('/login');
    } else {
      showToast({
        title: 'Invalid code',
        description: 'Please enter a valid 6-digit OTP code.',
        variant: 'error',
      });
    }
  };

  return (
    <div className="eco-card p-6 sm:p-8">
      <div className="mb-5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#14532D]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
          Two-Step Verification
        </span>
        <h1 className="mt-3 text-2xl font-bold text-[#1E293B]">Verify OTP Code</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Enter the 6-digit verification code sent to your email or phone.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <FormInput
          label="6-Digit OTP Code"
          placeholder="123456"
          maxLength={6}
          required
          error={errors.otp?.message}
          helperText="Demo hint: enter any 6 digits (e.g. 123456)"
          {...register('otp', {
            required: 'OTP code is required',
            pattern: { value: /^\d{6}$/, message: 'Must be exactly 6 digits' },
          })}
        />
        <button type="submit" className="eco-btn-primary w-full">
          Verify &amp; Continue
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[#64748B]">
        Need a new code?{' '}
        <Link to="/forgot-password" className="font-semibold text-[#14532D] hover:underline">
          Resend OTP
        </Link>
      </p>
    </div>
  );
};
