import React, { useState } from 'react';
import { UserPlus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { UserRole } from '../../types';
import { getDashboardPathForRole, ROLE_LABELS } from '../../utils/roleRouting';
import { EMAIL_REGEX } from '../../utils/validators';

interface RegisterFormValues {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  organization: string;
  location: string;
}

export const RegisterPage: React.FC = () => {
  const { register: registerAccount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    defaultValues: {
      role: 'individual',
      location: 'San Francisco, CA',
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (values: RegisterFormValues) => {
    setSubmitting(true);
    try {
      const createdUser = await registerAccount(values);
      showToast({
        title: 'Account created',
        description: `Welcome to EcoExchange AI (${ROLE_LABELS[createdUser.role]}).`,
        variant: 'success',
      });
      navigate(getDashboardPathForRole(createdUser.role), { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="eco-card p-6 sm:p-8">
      <div className="mb-6">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#14532D]">
          <UserPlus className="h-3.5 w-3.5 text-[#16A34A]" />
          Create Account
        </span>
        <h1 className="mt-3 text-2xl font-bold text-[#1E293B]">Join EcoExchange AI</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Select your role to launch a tailored e-waste marketplace workspace.
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormInput
            label="Full Name"
            placeholder="Jordan Taylor"
            required
            error={errors.name?.message}
            {...register('name', { required: 'Full name is required' })}
          />
          <FormInput
            label="Email Address"
            type="email"
            placeholder="jordan@example.com"
            required
            error={errors.email?.message}
            {...register('email', {
              required: 'Email is required',
              pattern: { value: EMAIL_REGEX, message: 'Enter a valid email address' },
            })}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectInput
            label="Account Type"
            required
            options={[
              { label: 'Individual User', value: 'individual' },
              { label: 'Business User', value: 'business' },
              { label: 'Authorized Recycler', value: 'recycler' },
              { label: 'Collection Partner', value: 'collector' },
            ]}
            {...register('role', { required: true })}
          />
          <FormInput
            label="City / Region"
            placeholder="Austin, TX"
            required
            error={errors.location?.message}
            {...register('location', { required: 'Location is required' })}
          />
        </div>

        {selectedRole !== 'individual' && (
          <FormInput
            label="Organization / Company Name"
            placeholder="GreenCore Circular Refineries"
            {...register('organization')}
          />
        )}

        <FormInput
          label="Password"
          type="password"
          placeholder="At least 6 characters"
          required
          error={errors.password?.message}
          {...register('password', {
            required: 'Password is required',
            minLength: { value: 6, message: 'Password must be at least 6 characters' },
          })}
        />

        <button type="submit" disabled={submitting} className="eco-btn-primary w-full">
          Create Account &amp; Continue
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[#64748B]">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-[#14532D] hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
};
