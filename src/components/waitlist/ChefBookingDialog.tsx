import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ChefBookingForm } from '@/components/chefs/ChefBookingForm';
import { Chef } from '@/api/types';

interface ChefBookingDialogProps {
  isOpen: boolean;
  onClose: () => void;
  chef: Chef;
  onSuccess?: () => void;
}

export function ChefBookingDialog({ isOpen, onClose, chef, onSuccess }: ChefBookingDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-5xl overflow-y-auto" aria-describedby="chef-booking-desc">
        <DialogHeader>
          <DialogTitle>Book Chef {chef.name}</DialogTitle>
          <DialogDescription id="chef-booking-desc">
            Complete the form to request a private chef booking. All fields marked * are required.
          </DialogDescription>
        </DialogHeader>
        <ChefBookingForm 
          chef={chef} 
          onCancel={onClose}
          onSuccess={() => {
            if (onSuccess) onSuccess();
            onClose();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
