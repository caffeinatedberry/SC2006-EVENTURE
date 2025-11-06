"use client";
import React, { useState, useRef } from "react";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { StatefulButton } from "@/components/ui/StatefulButton";
import { AccountResponse } from "@/types/account.type";
import { useApi } from "@/lib/apiAuth";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import SVG from "./SVG";

interface ProfileUpdateFormProps {
  profile: AccountResponse;
  onSuccess?: () => void;
}

type UpdateAccountPayload = {
  display_name?: string;
  first_name?: string;
  last_name?: string;
  avatar?: File | null;
  organisation_name?: string;
};

export function ProfileUpdateForm({ profile, onSuccess }: ProfileUpdateFormProps) {
  const api = useApi();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [formData, setFormData] = useState({
    display_name: profile.display_name || "",
    first_name: profile.first_name || "",
    last_name: profile.last_name || "",
    organisation_name: profile.organiser_profile?.organisation_name || "",
  });
  
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    profile.avatar || null
  );

  const updateProfileMutation = useMutation({
    mutationFn: async (data: UpdateAccountPayload) => {
      const formDataToSend = new FormData();
      
      // Only append changed fields
      if (data.display_name !== profile.display_name) {
        formDataToSend.append("display_name", data.display_name || "");
      }
      if (data.first_name !== profile.first_name) {
        formDataToSend.append("first_name", data.first_name || "");
      }
      if (data.last_name !== profile.last_name) {
        formDataToSend.append("last_name", data.last_name || "");
      }
      if (data.avatar) {
        formDataToSend.append("avatar", data.avatar);
      }
      if (profile.role === "O" && data.organisation_name !== profile.organiser_profile?.organisation_name) {
        formDataToSend.append("organisation_name", data.organisation_name || "");
      }

      const res = await api(`/accounts/${profile.id}/`, {
        method: "PATCH",
        body: formDataToSend,
      });

      if (!res.ok) {
        throw new Error(res.error?.detail || "Failed to update profile");
      }

      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account", profile.id] });
      toast.success("Profile updated successfully!");
      if (onSuccess) onSuccess();
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update profile");
    },
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Avatar image must be less than 5MB");
        return;
      }
      
      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast.error("Please select an image file");
        return;
      }

      setAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    await updateProfileMutation.mutateAsync({
      display_name: formData.display_name,
      first_name: formData.first_name,
      last_name: formData.last_name,
      avatar: avatarFile,
      organisation_name: formData.organisation_name,
    });
  };

  const isOrganiser = profile.role === "O";

  return (
    <form onSubmit={handleSubmit} className="space-y-6 p-4">
      {/* Avatar Upload Section */}
      <div className="flex flex-col items-center gap-4">
        <div className="relative lg:h-32 lg:w-32 not-lg:h-24 not-lg:w-24 rounded-full bg-zinc-500 overflow-hidden">
          {avatarPreview ? (
            <img
              src={avatarPreview}
              alt="Avatar preview"
              className="w-full h-full object-cover"
            />
          ) : (
            <SVG icon="user" className="fill-background" />
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarChange}
          className="hidden"
          id="avatar-upload"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="text-accent hover:underline text-sm font-medium"
        >
          Change Avatar
        </button>
      </div>

      {/* Form Fields */}
      <div className="space-y-4">
        <div>
          <Label htmlFor="display_name">Display Name *</Label>
          <Input
            id="display_name"
            name="display_name"
            value={formData.display_name}
            onChange={handleInputChange}
            placeholder="Enter display name"
            required
          />
        </div>

        <div>
          <Label htmlFor="first_name">First Name</Label>
          <Input
            id="first_name"
            name="first_name"
            value={formData.first_name}
            onChange={handleInputChange}
            placeholder="Enter first name"
            required={false}
          />
        </div>

        <div>
          <Label htmlFor="last_name">Last Name</Label>
          <Input
            id="last_name"
            name="last_name"
            value={formData.last_name}
            onChange={handleInputChange}
            placeholder="Enter last name"
            required={false}
          />
        </div>

        {isOrganiser && (
          <div>
            <Label htmlFor="organisation_name">Organisation Name</Label>
            <Input
              id="organisation_name"
              name="organisation_name"
              value={formData.organisation_name}
              onChange={handleInputChange}
              placeholder="Enter organisation name"
              required={false}
            />
          </div>
        )}

        {/* Read-only Email Field */}
        <div>
          <Label htmlFor="email">Email Address (Cannot be changed)</Label>
          <Input
            id="email"
            name="email"
            value={profile.email}
            disabled
            className="opacity-50 cursor-not-allowed"
          />
        </div>
      </div>

      {/* Submit Button */}
      <StatefulButton
        type="submit"
        state={
          updateProfileMutation.isPending
            ? "loading"
            : updateProfileMutation.isSuccess
            ? "success"
            : updateProfileMutation.isError
            ? "error"
            : "idle"
        }
        className="w-full"
      >
        Update Profile
      </StatefulButton>
    </form>
  );
}

