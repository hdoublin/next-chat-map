'use client';

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { PlaceAutocomplete } from '@/components/location/place-autocomplete';
import { Camera, Edit, X, LogOut, Save } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { getCoordinatesFromZipcode } from '@/lib/geocoding';
import { useAuth } from '@/context/auth-context';
import { uploadImageToS3 } from '@/lib/s3-client';
import type { user } from '@prisma/client';

interface ProfilePageProps {
  user: user;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (updatedUser: user) => void;
  enableEdit?: boolean;
  onSendMessage?: (user: user) => void;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  isOpen,
  onClose,
  onUpdate,
  enableEdit = false,
  onSendMessage,
}) => {
  const { signOutUser } = useAuth();
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState({
    firstname: user.firstname || '',
    lastname: user.lastname || '',
    username: user.username,
    email: user.email || '',
    zip: user.zip || '',
    address: user.address || '',
    description: user.description || '',
    avatar: user.avatar || '',
    position: user.position || null,
  });

  useEffect(() => {
    setFormData({
      firstname: user.firstname || '',
      lastname: user.lastname || '',
      username: user.username,
      email: user.email || '',
      zip: user.zip || '',
      address: user.address || '',
      description: user.description || '',
      avatar: user.avatar || '',
      position: user.position || null,
    });
  }, [user]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handlePlaceSelect = async (place: {
    address: string;
    zipCode: string;
    lat: number;
    lng: number;
  }) => {
    setFormData(prev => ({
      ...prev,
      address: place.address,
      zip: place.zipCode,
      position: { lat: place.lat, lng: place.lng },
    }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const key = `avatars/${Date.now()}-${file.name}`;
      const url = await uploadImageToS3(file, key);

      setFormData(prev => ({ ...prev, avatar: url }));

      // Auto-save avatar change
      const updatedUser = await apiClient.put('/api/me', { avatar: url });
      onUpdate(updatedUser);
    } catch (error) {
      console.error('Error uploading avatar:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      let updateData: any = {
        firstname: formData.firstname,
        lastname: formData.lastname,
        email: formData.email,
        zip: formData.zip,
        address: formData.address,
        description: formData.description,
        avatar: formData.avatar,
      };

      // If zipcode changed, update coordinates too
      if (formData.zip !== user.zip) {
        const coordinates = await getCoordinatesFromZipcode(formData.zip);
        if (coordinates) {
          updateData.position = coordinates;
        }
      } else if (formData.position) {
        updateData.position = formData.position;
      }

      const updatedUser = await apiClient.put('/api/me', updateData);

      // Update localStorage
      if (formData.zip) {
        localStorage.setItem('zipcode', formData.zip);
      }
      if (updateData.position) {
        localStorage.setItem('location', JSON.stringify(updateData.position));
      }

      onUpdate(updatedUser);
      setEditMode(false);

      // If zipcode changed, suggest refresh
      if (formData.zip !== user.zip) {
        if (window.confirm('Your location has been updated. Would you like to refresh to see nearby chats?')) {
          window.location.reload();
        }
      }
    } catch (error) {
      console.error('Error updating profile:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    if (window.confirm('Are you sure you want to log out?')) {
      await signOutUser();
    }
  };

  const getUserDisplayName = () => {
    const fullName = `${formData.firstname} ${formData.lastname}`.trim();
    return fullName || formData.username;
  };

  const getUserInitials = () => {
    const name = getUserDisplayName();
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>Profile</DialogTitle>
            {enableEdit && (
              <div className="flex gap-2">
                {!editMode ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditMode(true)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditMode(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            )}
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Avatar Section */}
          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <Avatar className="h-24 w-24">
                <AvatarImage src={formData.avatar} />
                <AvatarFallback className="text-lg">
                  {getUserInitials()}
                </AvatarFallback>
              </Avatar>

              {enableEdit && editMode && (
                <label
                  htmlFor="avatar-upload"
                  className="absolute -bottom-2 -right-2 bg-blue-500 hover:bg-blue-600 text-white rounded-full p-2 cursor-pointer transition-colors"
                >
                  <Camera className="h-4 w-4" />
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                    disabled={uploading}
                  />
                </label>
              )}

              {uploading && (
                <div className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                </div>
              )}
            </div>

            {/* Name Display/Edit */}
            {!editMode ? (
              <h2 className="text-xl font-semibold text-center">
                {getUserDisplayName()}
              </h2>
            ) : (
              <div className="w-full space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstname">First Name</Label>
                    <Input
                      id="firstname"
                      value={formData.firstname}
                      onChange={(e) => handleInputChange('firstname', e.target.value)}
                      placeholder="Enter first name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastname">Last Name</Label>
                    <Input
                      id="lastname"
                      value={formData.lastname}
                      onChange={(e) => handleInputChange('lastname', e.target.value)}
                      placeholder="Enter last name"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Profile Information Card */}
          {!editMode ? (
            <Card>
              <CardContent className="p-4 text-center space-y-3">
                {formData.description && (
                  <p className="text-gray-600">{formData.description}</p>
                )}
                {formData.address && (
                  <p className="text-sm text-gray-500 font-medium">
                    {formData.address}
                  </p>
                )}
                {formData.email && (
                  <p className="text-sm text-gray-500">
                    {formData.email}
                  </p>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="Enter email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Tell others about yourself..."
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <PlaceAutocomplete
                  originalAddress={formData.address}
                  onPlaceSelect={handlePlaceSelect}
                />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3">
            {editMode ? (
              <Button
                onClick={handleSave}
                disabled={saving}
                className="w-full"
              >
                {saving ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Save Changes
              </Button>
            ) : (
              <>
                {!enableEdit && onSendMessage && (
                  <Button
                    onClick={() => onSendMessage(user)}
                    className="w-full"
                  >
                    Send Message
                  </Button>
                )}

                {enableEdit && (
                  <Button
                    onClick={handleLogout}
                    variant="destructive"
                    className="w-full"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Log Out
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};