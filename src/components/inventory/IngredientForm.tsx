
import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

const ingredientSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  category: z.string().min(1, 'Category is required'),
  unit: z.string().min(1, 'Unit is required'),
  description: z.string().optional(),
  allergens: z.string().optional(),
});

type IngredientFormData = z.infer<typeof ingredientSchema>;

const CATEGORIES = [
  'Proteins',
  'Vegetables',
  'Fruits',
  'Dairy',
  'Grains',
  'Spices & Herbs',
  'Oils & Fats',
  'Beverages',
  'Condiments',
  'Baking',
  'Other',
];

const UNITS = [
  'kg',
  'lbs',
  'g',
  'oz',
  'L',
  'ml',
  'cups',
  'tbsp',
  'tsp',
  'pieces',
  'dozen',
];

export function IngredientForm() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<IngredientFormData>({
    resolver: zodResolver(ingredientSchema),
    defaultValues: {
      name: '',
      category: '',
      unit: '',
      description: '',
      allergens: '',
    },
  });

  const createIngredientMutation = useMutation({
    mutationFn: async (data: IngredientFormData) => {
      const { error } = await supabase
        .from('ingredients')
        .insert([{
          name: data.name,
          category: data.category,
          unit: data.unit,
          description: data.description || null,
          allergens: data.allergens ? data.allergens.split(',').map(a => a.trim()) : null,
        }]);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory-list'] });
      toast({ title: 'Ingredient created successfully' });
      form.reset();
    },
    onError: (error) => {
      toast({
        title: 'Error creating ingredient',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: IngredientFormData) => {
    createIngredientMutation.mutate(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Organic Tomatoes" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="category"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="unit"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Unit of Measurement</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select unit" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {UNITS.map((unit) => (
                    <SelectItem key={unit} value={unit}>
                      {unit}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description (Optional)</FormLabel>
              <FormControl>
                <Textarea 
                  placeholder="Additional details about this ingredient..."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="allergens"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Allergens (Optional)</FormLabel>
              <FormControl>
                <Input 
                  placeholder="e.g., nuts, dairy, gluten (comma separated)"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button 
          type="submit" 
          className="w-full"
          disabled={createIngredientMutation.isPending}
        >
          {createIngredientMutation.isPending ? 'Creating...' : 'Create Ingredient'}
        </Button>
      </form>
    </Form>
  );
}
