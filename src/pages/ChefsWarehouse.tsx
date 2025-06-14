import { useState, useEffect, useRef, useCallback } from 'react';
import { useQuery } from "@tanstack/react-query";
import { ChefHat, Search, Filter, ShoppingBag, Clock, MapPin, ExternalLink, Plus, Edit, Trash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuCheckboxItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { ChefWaitlistForm } from "@/components/waitlist/ChefWaitlistForm";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { roleApi } from "@/api/role";
import { ChefBookingDialog } from "@/components/waitlist/ChefBookingDialog";
import { useNavigate } from "react-router-dom";
import { Chef, UserRole } from "@/api/types";
import { useMutation } from "@tanstack/react-query";

const specialties = [
  "Italian", "French", "Japanese", "Mediterranean", "Pastry", 
  "Vegan", "Seafood", "Molecular", "BBQ", "Farm-to-Table"
];

const createChefMutation = useMutation({
  mutationFn: async (chefData: any) => {
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) throw new Error('User not authenticated');
    
    const chefWithUserId = {
      ...chefData,
      user_id: user.user.id
    };
    
    return supabase
      .from('chefs')
      .insert(chefWithUserId)
      .select()
      .single();
  }
});

function ChefCard({ chef, onEdit, onDelete, canEdit }: { chef: Chef, onEdit?: (chef: Chef) => void, onDelete?: (id: string) => void, canEdit?: boolean }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const handleBookChef = () => {
    if (!user) {
      toast.error("Please log in to book a chef", {
        action: {
          label: "Log in",
          onClick: () => navigate('/login')
        }
      });
      return;
    }
    
    setIsDialogOpen(true);
  };
  
  return (
    <Card className="overflow-hidden hover:shadow-md transition-shadow relative">
      {canEdit && (
        <div className="absolute top-2 right-2 flex gap-1 z-10">
          <Button size="icon" variant="ghost" className="h-8 w-8 bg-black/40 hover:bg-black/60 text-white" onClick={() => onEdit && onEdit(chef)}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button size="icon" variant="ghost" className="h-8 w-8 bg-black/40 hover:bg-black/60 text-white" onClick={() => onDelete && onDelete(chef.id)}>
            <Trash className="h-4 w-4" />
          </Button>
        </div>
      )}
      <div className="aspect-[4/3] relative overflow-hidden">
        <img 
          src={chef.image || "https://placehold.co/600x400?text=No+Image"} 
          alt={chef.name} 
          className="w-full h-full object-cover transition-transform hover:scale-105 duration-500"
        />
        <Badge className="absolute top-3 right-3 bg-black/70 hover:bg-black/70">
          ${chef.hourly_rate}/hr
        </Badge>
      </div>
      
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl">{chef.name}</CardTitle>
            <CardDescription className="flex items-center mt-1">
              <ChefHat className="mr-2 h-4 w-4" />
              {chef.specialty} Cuisine
            </CardDescription>
          </div>
          <Avatar>
            <AvatarImage src={chef.image || undefined} />
            <AvatarFallback>{chef.name.split(' ').map((n: string) => n[0]).join('')}</AvatarFallback>
          </Avatar>
        </div>
      </CardHeader>
      
      <CardContent className="pb-3">
        <div className="space-y-2 text-sm">
          <div className="flex items-start">
            <Clock className="h-4 w-4 mr-2 mt-0.5 text-muted-foreground" />
            <div>{chef.years_experience} years of experience</div>
          </div>
          <div className="flex items-start">
            <MapPin className="h-4 w-4 mr-2 mt-0.5 text-muted-foreground" />
            <div>{chef.location}</div>
          </div>
        </div>
        
        <div className="mt-3">
          <h4 className="text-sm font-medium mb-2">Signature Dishes:</h4>
          <div className="flex flex-wrap gap-1">
            {chef.signature_dishes && chef.signature_dishes.map((dish: string) => (
              <Badge key={dish} variant="secondary" className="font-normal">
                {dish}
              </Badge>
            ))}
          </div>
        </div>
      </CardContent>
      
      <CardFooter>
        <Button className="w-full" onClick={handleBookChef}>Book Chef</Button>
      </CardFooter>

      {isDialogOpen && (
        <ChefBookingDialog 
          isOpen={isDialogOpen} 
          onClose={() => setIsDialogOpen(false)} 
          chef={chef}
          onSuccess={() => {
            toast.success("Booking submitted successfully!");
            navigate('/chef-bookings');
          }}
        />
      )}
    </Card>
  );
}

function ChefForm({ chef, onSave, onCancel }: { chef?: Chef, onSave: (data: Partial<Chef>) => void, onCancel: () => void }) {
  const [name, setName] = useState(chef?.name || '');
  const [specialty, setSpecialty] = useState(chef?.specialty || '');
  const [location, setLocation] = useState(chef?.location || '');
  const [yearsExperience, setYearsExperience] = useState(chef?.years_experience || 0);
  const [hourlyRate, setHourlyRate] = useState(chef?.hourly_rate || 0);
  const [bio, setBio] = useState(chef?.bio || '');
  const [signatureDishes, setSignatureDishes] = useState(chef?.signature_dishes?.join(', ') || '');
  const [languages, setLanguages] = useState(chef?.languages?.join(', ') || '');
  const [image, setImage] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(chef?.image || null);
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setImage(selectedFile);
      
      // Create preview URL for the selected image
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    
    try {
      let imageUrl = chef?.image || null;
      
      // Upload image if selected
      if (image) {
        const fileExt = image.name.split('.').pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `chefs/${fileName}`;
        
        const { error: uploadError, data } = await supabase.storage
          .from('chef-images')
          .upload(filePath, image);
        
        if (uploadError) {
          throw uploadError;
        }
        
        // Get public URL for the uploaded image
        const { data: { publicUrl } } = supabase.storage
          .from('chef-images')
          .getPublicUrl(filePath);
          
        imageUrl = publicUrl;
      }
      
      const chefData: Partial<Chef> = {
        name,
        specialty,
        location,
        years_experience: yearsExperience,
        hourly_rate: hourlyRate,
        bio,
        signature_dishes: signatureDishes.split(',').map(dish => dish.trim()).filter(Boolean),
        languages: languages.split(',').map(lang => lang.trim()).filter(Boolean),
        image: imageUrl
      };
      
      if (chef?.id) {
        chefData.id = chef.id;
      }
      
      onSave(chefData);
    } catch (error) {
      console.error('Error uploading image:', error);
      toast.error('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };
  
  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="chefImage">Chef Image</Label>
        <div className="mt-1 flex items-center">
          {imagePreview ? (
            <div className="relative w-32 h-32 rounded overflow-hidden mr-4">
              <img src={imagePreview} alt="Chef preview" className="w-full h-full object-cover" />
              <Button 
                type="button" 
                variant="secondary" 
                size="sm" 
                className="absolute bottom-1 right-1"
                onClick={() => {
                  setImage(null);
                  setImagePreview(null);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                  }
                }}
              >
                Change
              </Button>
            </div>
          ) : (
            <div className="w-32 h-32 border-2 border-dashed border-gray-300 rounded flex items-center justify-center mr-4">
              <ChefHat className="h-10 w-10 text-gray-400" />
            </div>
          )}
          <div className="flex-1">
            <input
              id="chefImage"
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleFileChange}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
            />
            <p className="mt-1 text-xs text-gray-500">
              Recommended: 800x600px (4:3), JPEG or PNG
            </p>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Chef Name</Label>
          <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="specialty">Specialty</Label>
          <Select value={specialty} onValueChange={setSpecialty}>
            <SelectTrigger>
              <SelectValue placeholder="Select specialty" />
            </SelectTrigger>
            <SelectContent>
              {specialties.map((spec) => (
                <SelectItem key={spec} value={spec}>
                  {spec}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="location">Location</Label>
        <Input id="location" value={location} onChange={(e) => setLocation(e.target.value)} required />
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="yearsExperience">Years of Experience</Label>
          <Input 
            id="yearsExperience" 
            type="number" 
            min="0" 
            value={yearsExperience} 
            onChange={(e) => setYearsExperience(parseInt(e.target.value))} 
            required 
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="hourlyRate">Hourly Rate ($)</Label>
          <Input 
            id="hourlyRate" 
            type="number" 
            min="0" 
            step="0.01" 
            value={hourlyRate} 
            onChange={(e) => setHourlyRate(parseFloat(e.target.value))} 
            required 
          />
        </div>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="bio">Bio</Label>
        <Textarea 
          id="bio" 
          value={bio} 
          onChange={(e) => setBio(e.target.value)} 
          rows={3}
        />
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="signatureDishes">Signature Dishes (comma separated)</Label>
        <Input 
          id="signatureDishes" 
          value={signatureDishes} 
          onChange={(e) => setSignatureDishes(e.target.value)} 
        />
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="languages">Languages (comma separated)</Label>
        <Input 
          id="languages" 
          value={languages} 
          onChange={(e) => setLanguages(e.target.value)} 
        />
      </div>
      
      <div className="flex justify-end space-x-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={uploading}>
          {uploading ? 'Saving...' : chef ? 'Update Chef' : 'Create Chef'}
        </Button>
      </div>
    </form>
  );
}

export default function ChefsWarehouse() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [filteredChefs, setFilteredChefs] = useState<Chef[]>([]);
  const [isAddChefDialogOpen, setIsAddChefDialogOpen] = useState(false);
  const [editingChef, setEditingChef] = useState<Chef | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [chefToDelete, setChefToDelete] = useState<string | null>(null);
  const { user } = useAuth();

  const canManageChefs = user && user.role ? roleApi.hasPermission(user.role as UserRole, 'manager') : false;
  const isSuperAdmin = user && user.role === 'superadmin';

  const { 
    data: chefs, 
    isLoading, 
    error,
    refetch
  } = useQuery({
    queryKey: ["chefs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('chefs')
        .select('*');
      
      if (error) {
        console.error("Error fetching chefs:", error);
        throw error;
      }
      
      return data as Chef[];
    }
  });

  const applyFilters = useCallback((data: Chef[]) => {
    let filtered = [...data];

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (chef) =>
          chef.name.toLowerCase().includes(term) ||
          chef.specialty.toLowerCase().includes(term) ||
          chef.signature_dishes?.some((dish: string) =>
            dish.toLowerCase().includes(term)
          )
      );
    }

    if (selectedSpecialties.length > 0) {
      filtered = filtered.filter((chef) =>
        selectedSpecialties.includes(chef.specialty)
      );
    }

    setFilteredChefs(filtered);
  }, [searchTerm, selectedSpecialties]);

  useEffect(() => {
    if (!chefs) return;

    applyFilters(chefs);
  }, [chefs, searchTerm, selectedSpecialties, applyFilters]);

  const toggleSpecialty = (specialty: string) => {
    setSelectedSpecialties(prev => 
      prev.includes(specialty) 
        ? prev.filter(s => s !== specialty)
        : [...prev, specialty]
    );
  };

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedSpecialties([]);
    if (chefs) setFilteredChefs(chefs);
  };

  const handleSaveChef = async (chefData: Partial<Chef>) => {
    try {
      if (chefData.id) {
        // Update existing chef
        const { error } = await supabase
          .from('chefs')
          .update({
            name: chefData.name,
            specialty: chefData.specialty,
            location: chefData.location,
            years_experience: chefData.years_experience,
            hourly_rate: chefData.hourly_rate,
            bio: chefData.bio,
            signature_dishes: chefData.signature_dishes,
            languages: chefData.languages,
            image: chefData.image,
            updated_at: new Date().toISOString()
          })
          .eq('id', chefData.id);
          
        if (error) throw error;
        toast.success('Chef updated successfully');
      } else {
        // Create new chef
        const { error } = await supabase
          .from('chefs')
          .insert({
            name: chefData.name,
            specialty: chefData.specialty,
            location: chefData.location,
            years_experience: chefData.years_experience,
            hourly_rate: chefData.hourly_rate,
            bio: chefData.bio,
            signature_dishes: chefData.signature_dishes,
            languages: chefData.languages,
            image: chefData.image
          });
          
        if (error) throw error;
        toast.success('Chef created successfully');
      }
      
      setIsAddChefDialogOpen(false);
      setEditingChef(null);
      refetch();
    } catch (error) {
      console.error('Error saving chef:', error);
      toast.error('Failed to save chef');
    }
  };
  
  const handleEditChef = (chef: Chef) => {
    setEditingChef(chef);
    setIsAddChefDialogOpen(true);
  };
  
  const handleDeleteClick = (id: string) => {
    setChefToDelete(id);
    setDeleteConfirmOpen(true);
  };
  
  const confirmDelete = async () => {
    if (!chefToDelete) return;
    
    try {
      const { error } = await supabase
        .from('chefs')
        .delete()
        .eq('id', chefToDelete);
        
      if (error) throw error;
      
      toast.success('Chef deleted successfully');
      refetch();
    } catch (error) {
      console.error('Error deleting chef:', error);
      toast.error('Failed to delete chef');
    } finally {
      setDeleteConfirmOpen(false);
      setChefToDelete(null);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-muted/30 flex items-center justify-center">
        <div className="bg-card border rounded-xl p-6 max-w-md">
          <ChefHat className="h-12 w-12 text-destructive mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-center mb-2">Error Loading Chefs</h2>
          <p className="text-muted-foreground text-center mb-4">
            We couldn't load the chef profiles. Please try again later.
          </p>
          <Button className="w-full" onClick={() => window.location.reload()}>
            Refresh Page
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <div className="relative bg-gradient-to-r from-primary to-primary-dark h-64 flex items-center">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-bold text-white mb-4">
              Chefs Warehouse
            </h1>
            <p className="text-xl text-white/90 mb-6">
              Hire professional chefs to cook in your home or at your event
            </p>
          </div>
        </div>
      </div>
      
      <div className="container mx-auto px-4 py-8">
        <div className="bg-card shadow-sm rounded-xl -mt-16 mb-8 p-4">
          <div className="flex flex-col md:flex-row gap-4 justify-between">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by chef name, cuisine or signature dish..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            
            <div className="flex gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2">
                    <Filter className="h-4 w-4" />
                    Specialty
                    {selectedSpecialties.length > 0 && (
                      <Badge variant="secondary" className="ml-1">
                        {selectedSpecialties.length}
                      </Badge>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  {specialties.map((specialty) => (
                    <DropdownMenuCheckboxItem
                      key={specialty}
                      checked={selectedSpecialties.includes(specialty)}
                      onCheckedChange={() => toggleSpecialty(specialty)}
                    >
                      {specialty}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              
              {(searchTerm || selectedSpecialties.length > 0) && (
                <Button variant="outline" onClick={clearFilters}>
                  Clear Filters
                </Button>
              )}
              
              {canManageChefs && (
                <Button onClick={() => {
                  setEditingChef(null);
                  setIsAddChefDialogOpen(true);
                }}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Chef
                </Button>
              )}
            </div>
          </div>
        </div>
        
        <Tabs defaultValue="all" className="mb-8">
          <TabsList>
            <TabsTrigger value="all">All Chefs</TabsTrigger>
            <TabsTrigger value="available">Available Now</TabsTrigger>
            <TabsTrigger value="featured">Featured</TabsTrigger>
            <TabsTrigger value="new">Newly Added</TabsTrigger>
          </TabsList>
          
          <TabsContent value="all" className="mt-6">
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[...Array(4)].map((_, i) => (
                  <Card key={i} className="overflow-hidden">
                    <Skeleton className="aspect-[4/3] w-full" />
                    <CardHeader className="pb-3">
                      <Skeleton className="h-6 w-3/4 mb-2" />
                      <Skeleton className="h-4 w-1/2" />
                    </CardHeader>
                    <CardContent className="pb-3">
                      <Skeleton className="h-4 w-full mb-2" />
                      <Skeleton className="h-4 w-full mb-2" />
                      <Skeleton className="h-4 w-3/4" />
                    </CardContent>
                    <CardFooter>
                      <Skeleton className="h-10 w-full" />
                    </CardFooter>
                  </Card>
                ))}
              </div>
            ) : filteredChefs.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredChefs.map((chef) => (
                  <ChefCard 
                    key={chef.id} 
                    chef={chef} 
                    canEdit={canManageChefs} 
                    onEdit={handleEditChef} 
                    onDelete={handleDeleteClick} 
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="bg-muted inline-flex rounded-full p-6 mb-4">
                  <ChefHat className="h-10 w-10 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">No chefs found</h3>
                <p className="text-muted-foreground mb-4">
                  We couldn't find any chefs matching your criteria.
                </p>
                <Button onClick={clearFilters}>Clear Filters</Button>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="available" className="mt-6">
            {!isLoading && chefs && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {chefs
                  .filter(chef => chef.available_dates && chef.available_dates.length > 0)
                  .slice(0, 4)
                  .map((chef) => (
                    <ChefCard 
                      key={chef.id} 
                      chef={chef} 
                      canEdit={canManageChefs} 
                      onEdit={handleEditChef} 
                      onDelete={handleDeleteClick}
                    />
                  ))
                }
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="featured" className="mt-6">
            {!isLoading && chefs && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {chefs
                  .filter(chef => chef.specialty === 'Mediterranean' || chef.specialty === 'Japanese')
                  .slice(0, 4)
                  .map((chef) => (
                    <ChefCard 
                      key={chef.id} 
                      chef={chef} 
                      canEdit={canManageChefs} 
                      onEdit={handleEditChef} 
                      onDelete={handleDeleteClick}
                    />
                  ))
                }
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="new" className="mt-6">
            {!isLoading && chefs && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[...chefs]
                  .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                  .slice(0, 2)
                  .map((chef) => (
                    <ChefCard 
                      key={chef.id} 
                      chef={chef} 
                      canEdit={canManageChefs} 
                      onEdit={handleEditChef} 
                      onDelete={handleDeleteClick}
                    />
                  ))
                }
              </div>
            )}
          </TabsContent>
        </Tabs>
        
        {/* Add/Edit Chef Dialog */}
        <Dialog open={isAddChefDialogOpen} onOpenChange={setIsAddChefDialogOpen}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>{editingChef ? 'Edit Chef Profile' : 'Add New Chef'}</DialogTitle>
              <DialogDescription>
                {editingChef 
                  ? 'Update the chef profile details below.' 
                  : 'Fill in the chef profile details below to add them to the platform.'}
              </DialogDescription>
            </DialogHeader>
            <ChefForm 
              chef={editingChef || undefined}
              onSave={handleSaveChef}
              onCancel={() => {
                setIsAddChefDialogOpen(false);
                setEditingChef(null);
              }}
            />
          </DialogContent>
        </Dialog>
        
        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Deletion</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete this chef profile? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteConfirmOpen(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={confirmDelete}>
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        
        <div className="bg-card border rounded-xl p-6 mb-8">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <h2 className="text-2xl font-bold mb-4">How It Works</h2>
              <div className="space-y-4">
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">1</div>
                  <div>
                    <h3 className="font-medium">Browse and Select</h3>
                    <p className="text-muted-foreground">Browse our curated selection of professional chefs and find the perfect match for your event or private dining experience.</p>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">2</div>
                  <div>
                    <h3 className="font-medium">Book Your Date</h3>
                    <p className="text-muted-foreground">Choose your preferred date and time, discuss menu preferences, and finalize the details directly with your chef.</p>
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">3</div>
                  <div>
                    <h3 className="font-medium">Enjoy Your Experience</h3>
                    <p className="text-muted-foreground">Your chef will arrive with all necessary ingredients and equipment, prepare a delicious meal, and handle cleanup.</p>
                  </div>
                </div>
              </div>
              
              <Button className="mt-6">
                Learn More
              </Button>
            </div>
            
            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1577106263724-2c8e03bfe9cf?q=80&w=2070" 
                alt="Chef cooking" 
                className="rounded-lg shadow-md"
              />
              <div className="absolute -bottom-4 -right-4 bg-card border shadow-lg rounded-lg p-4 max-w-xs">
                <div className="flex items-center gap-3 mb-2">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src="https://images.unsplash.com/photo-1583394293214-28ded15ee548?q=80&w=1000" />
                    <AvatarFallback>OM</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">Olivia Martinez</p>
                    <p className="text-sm text-muted-foreground">Mediterranean Chef</p>
                  </div>
                </div>
                <p className="text-sm">"I love bringing restaurant-quality experiences directly to people's homes. It creates a personal connection you can't get anywhere else."</p>
              </div>
            </div>
          </div>
        </div>
        
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <ChefHat className="h-12 w-12 text-primary mb-4" />
              <CardTitle>Experienced Professionals</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">All our chefs are vetted professionals with restaurant experience, culinary degrees, and a passion for creating exceptional dining experiences.</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <ShoppingBag className="h-12 w-12 text-primary mb-4" />
              <CardTitle>Ingredients Included</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Your chef will bring all the fresh, high-quality ingredients needed for your menu. Special dietary needs and preferences are accommodated.</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <ExternalLink className="h-12 w-12 text-primary mb-4" />
              <CardTitle>Flexible Booking</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">From intimate dinners to large events, our chefs are available for various occasions. Book in advance or find last-minute availability.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
