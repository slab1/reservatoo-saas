
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, ArrowRight } from "lucide-react";

const businessInfoSchema = z.object({
  businessName: z.string().min(2, 'Business name is required'),
  businessEmail: z.string().email('Valid email is required'),
  businessPhone: z.string().min(10, 'Valid phone number is required'),
  contactName: z.string().min(2, 'Contact name is required'),
  businessLicense: z.string().optional(),
  taxId: z.string().optional(),
});

const addressSchema = z.object({
  street: z.string().min(5, 'Street address is required'),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State is required'),
  zipCode: z.string().min(5, 'ZIP code is required'),
  country: z.string().default('United States'),
});

const agreementSchema = z.object({
  acceptTerms: z.boolean().refine(val => val === true, 'You must accept the terms and conditions'),
  acceptPrivacy: z.boolean().refine(val => val === true, 'You must accept the privacy policy'),
  marketingEmails: z.boolean().default(false),
});

type BusinessInfo = z.infer<typeof businessInfoSchema>;
type Address = z.infer<typeof addressSchema>;
type Agreement = z.infer<typeof agreementSchema>;

interface PartnerRegistrationFormProps {
  selectedPlanId: string | null;
  onSubmit: (data: {
    businessInfo: BusinessInfo;
    address: Address;
    agreement: Agreement;
    selectedPlanId: string;
  }) => void;
  onBack: () => void;
  loading?: boolean;
}

export const PartnerRegistrationForm: React.FC<PartnerRegistrationFormProps> = ({
  selectedPlanId,
  onSubmit,
  onBack,
  loading = false
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;

  const businessForm = useForm<BusinessInfo>({
    resolver: zodResolver(businessInfoSchema)
  });

  const addressForm = useForm<Address>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      country: 'United States'
    }
  });

  const agreementForm = useForm<Agreement>({
    resolver: zodResolver(agreementSchema)
  });

  const handleNext = async () => {
    let isValid = false;
    
    if (currentStep === 1) {
      isValid = await businessForm.trigger();
    } else if (currentStep === 2) {
      isValid = await addressForm.trigger();
    }
    
    if (isValid && currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      onBack();
    }
  };

  const handleSubmit = async () => {
    const agreementValid = await agreementForm.trigger();
    if (!agreementValid || !selectedPlanId) return;

    const businessInfo = businessForm.getValues();
    const address = addressForm.getValues();
    const agreement = agreementForm.getValues();

    onSubmit({
      businessInfo,
      address,
      agreement,
      selectedPlanId
    });
  };

  const progress = (currentStep / totalSteps) * 100;

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Partner Registration</CardTitle>
              <CardDescription>
                Step {currentStep} of {totalSteps}
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={handleBack}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          </div>
          <Progress value={progress} className="w-full" />
        </CardHeader>

        <CardContent className="space-y-6">
          {currentStep === 1 && (
            <form className="space-y-4">
              <h3 className="text-lg font-semibold">Business Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="businessName">Business Name *</Label>
                  <Input
                    id="businessName"
                    {...businessForm.register('businessName')}
                    placeholder="Your Restaurant Name"
                  />
                  {businessForm.formState.errors.businessName && (
                    <p className="text-red-500 text-sm mt-1">
                      {businessForm.formState.errors.businessName.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="contactName">Contact Name *</Label>
                  <Input
                    id="contactName"
                    {...businessForm.register('contactName')}
                    placeholder="Your Full Name"
                  />
                  {businessForm.formState.errors.contactName && (
                    <p className="text-red-500 text-sm mt-1">
                      {businessForm.formState.errors.contactName.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="businessEmail">Business Email *</Label>
                  <Input
                    id="businessEmail"
                    type="email"
                    {...businessForm.register('businessEmail')}
                    placeholder="contact@restaurant.com"
                  />
                  {businessForm.formState.errors.businessEmail && (
                    <p className="text-red-500 text-sm mt-1">
                      {businessForm.formState.errors.businessEmail.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="businessPhone">Business Phone *</Label>
                  <Input
                    id="businessPhone"
                    {...businessForm.register('businessPhone')}
                    placeholder="(555) 123-4567"
                  />
                  {businessForm.formState.errors.businessPhone && (
                    <p className="text-red-500 text-sm mt-1">
                      {businessForm.formState.errors.businessPhone.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="businessLicense">Business License (Optional)</Label>
                  <Input
                    id="businessLicense"
                    {...businessForm.register('businessLicense')}
                    placeholder="License Number"
                  />
                </div>

                <div>
                  <Label htmlFor="taxId">Tax ID (Optional)</Label>
                  <Input
                    id="taxId"
                    {...businessForm.register('taxId')}
                    placeholder="Tax Identification Number"
                  />
                </div>
              </div>
            </form>
          )}

          {currentStep === 2 && (
            <form className="space-y-4">
              <h3 className="text-lg font-semibold">Business Address</h3>
              
              <div>
                <Label htmlFor="street">Street Address *</Label>
                <Input
                  id="street"
                  {...addressForm.register('street')}
                  placeholder="123 Main Street"
                />
                {addressForm.formState.errors.street && (
                  <p className="text-red-500 text-sm mt-1">
                    {addressForm.formState.errors.street.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="city">City *</Label>
                  <Input
                    id="city"
                    {...addressForm.register('city')}
                    placeholder="City"
                  />
                  {addressForm.formState.errors.city && (
                    <p className="text-red-500 text-sm mt-1">
                      {addressForm.formState.errors.city.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="state">State *</Label>
                  <Input
                    id="state"
                    {...addressForm.register('state')}
                    placeholder="State"
                  />
                  {addressForm.formState.errors.state && (
                    <p className="text-red-500 text-sm mt-1">
                      {addressForm.formState.errors.state.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="zipCode">ZIP Code *</Label>
                  <Input
                    id="zipCode"
                    {...addressForm.register('zipCode')}
                    placeholder="12345"
                  />
                  {addressForm.formState.errors.zipCode && (
                    <p className="text-red-500 text-sm mt-1">
                      {addressForm.formState.errors.zipCode.message}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="country">Country *</Label>
                <Input
                  id="country"
                  {...addressForm.register('country')}
                  placeholder="United States"
                />
              </div>
            </form>
          )}

          {currentStep === 3 && (
            <form className="space-y-6">
              <h3 className="text-lg font-semibold">Terms and Agreements</h3>
              
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="acceptTerms"
                    checked={agreementForm.watch('acceptTerms')}
                    onCheckedChange={(checked) => agreementForm.setValue('acceptTerms', checked as boolean)}
                  />
                  <div className="text-sm">
                    <Label htmlFor="acceptTerms" className="font-medium">
                      I accept the Terms and Conditions *
                    </Label>
                    <p className="text-gray-500 mt-1">
                      By checking this box, you agree to our terms of service and user agreement.
                    </p>
                  </div>
                </div>
                {agreementForm.formState.errors.acceptTerms && (
                  <p className="text-red-500 text-sm">
                    {agreementForm.formState.errors.acceptTerms.message}
                  </p>
                )}

                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="acceptPrivacy"
                    checked={agreementForm.watch('acceptPrivacy')}
                    onCheckedChange={(checked) => agreementForm.setValue('acceptPrivacy', checked as boolean)}
                  />
                  <div className="text-sm">
                    <Label htmlFor="acceptPrivacy" className="font-medium">
                      I accept the Privacy Policy *
                    </Label>
                    <p className="text-gray-500 mt-1">
                      We will protect your personal information according to our privacy policy.
                    </p>
                  </div>
                </div>
                {agreementForm.formState.errors.acceptPrivacy && (
                  <p className="text-red-500 text-sm">
                    {agreementForm.formState.errors.acceptPrivacy.message}
                  </p>
                )}

                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="marketingEmails"
                    checked={agreementForm.watch('marketingEmails')}
                    onCheckedChange={(checked) => agreementForm.setValue('marketingEmails', checked as boolean)}
                  />
                  <div className="text-sm">
                    <Label htmlFor="marketingEmails" className="font-medium">
                      Send me marketing emails
                    </Label>
                    <p className="text-gray-500 mt-1">
                      Receive updates about new features, tips, and special offers.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium text-blue-900">14-Day Free Trial</h4>
                <p className="text-sm text-blue-700 mt-1">
                  Your trial will begin immediately after registration. No payment required until your trial ends.
                </p>
              </div>
            </form>
          )}

          <div className="flex justify-between pt-6">
            <Button
              type="button"
              variant="outline"
              onClick={handleBack}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              {currentStep === 1 ? 'Back to Plans' : 'Previous'}
            </Button>

            {currentStep < totalSteps ? (
              <Button onClick={handleNext}>
                Next
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button 
                onClick={handleSubmit} 
                className="bg-blue-600 hover:bg-blue-700"
                disabled={loading}
              >
                {loading ? 'Creating Account...' : 'Complete Registration'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
