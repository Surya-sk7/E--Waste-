import React from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { FormInput } from '../../components/forms/FormInput';
import { SelectInput } from '../../components/forms/SelectInput';
import { useToast } from '../../hooks/useToast';

interface ContactFormValues {
  name: string;
  email: string;
  topic: string;
  message: string;
}

export const ContactPage: React.FC = () => {
  const { showToast } = useToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>();

  const onSubmit = (data: ContactFormValues) => {
    showToast({
      title: 'Message received',
      description: `Thanks ${data.name}, our circular partnerships team will reply to ${data.email}.`,
      variant: 'success',
    });
    reset();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
              Get In Touch
            </p>
            <h1 className="mt-1 text-3xl font-bold text-[#1E293B]">Contact EcoExchange AI</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
              Questions about enterprise ITAD onboarding, recycler compliance, or fleet integration?
              Reach out to our team.
            </p>
          </div>

          <div className="eco-card space-y-4 p-6 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-5 w-5 text-[#16A34A]" />
              <div>
                <p className="font-semibold text-[#1E293B]">Email</p>
                <p className="text-[#64748B]">support@ecoexchange.ai</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-5 w-5 text-[#16A34A]" />
              <div>
                <p className="font-semibold text-[#1E293B]">Enterprise Desk</p>
                <p className="text-[#64748B]">+1 (800) 555-0199</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-5 w-5 text-[#16A34A]" />
              <div>
                <p className="font-semibold text-[#1E293B]">Headquarters</p>
                <p className="text-[#64748B]">548 Market St, San Francisco, CA 94104</p>
              </div>
            </div>
          </div>
        </div>

        <div className="eco-card p-6 sm:p-8 lg:col-span-7">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormInput
                label="Full Name"
                placeholder="Alex Morgan"
                required
                error={errors.name?.message}
                {...register('name', { required: 'Name is required' })}
              />
              <FormInput
                label="Work or Personal Email"
                type="email"
                placeholder="alex@company.com"
                required
                error={errors.email?.message}
                {...register('email', { required: 'Email is required' })}
              />
            </div>

            <SelectInput
              label="Inquiry Topic"
              required
              error={errors.topic?.message}
              placeholder="Select a topic"
              options={[
                { label: 'Enterprise ITAD Recycling', value: 'enterprise' },
                { label: 'Recycler Partner Onboarding', value: 'recycler' },
                { label: 'Collection Fleet Partnership', value: 'collector' },
                { label: 'General Support', value: 'support' },
              ]}
              {...register('topic', { required: 'Please select a topic' })}
            />

            <div className="space-y-1.5">
              <label htmlFor="contact-message" className="block text-sm font-medium text-[#1E293B]">
                Message <span className="text-rose-500">*</span>
              </label>
              <textarea
                id="contact-message"
                rows={4}
                placeholder="Tell us about your e-waste volume or inquiry..."
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#1E293B] placeholder:text-[#64748B] focus:border-[#16A34A] focus:outline-none focus:ring-2 focus:ring-[#22C55E]/20"
                {...register('message', { required: 'Message is required' })}
              />
              {errors.message && (
                <p className="text-xs font-medium text-rose-600">{errors.message.message}</p>
              )}
            </div>

            <button type="submit" className="eco-btn-primary">
              Send Inquiry
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
