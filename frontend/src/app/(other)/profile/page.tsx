"use client";
import { toast } from "sonner";
import SVG from "@/components/SVG";
import { useApi } from "@/lib/apiAuth";
import { formatDate } from "@/lib/utils";
import { useRef, useState } from "react";
import { Oops } from "@/components/ui/Oops";
import { Label } from "@/components/ui/Label";
import { Loader } from "@/components/ui/Loader";
import { useQuery } from "@tanstack/react-query";
import { signOut, useSession } from "next-auth/react";
import { AccountResponse } from "@/types/account.type";
import { ProfileUpdateForm } from "@/components/ProfileUpdateForm";
import { useRouter } from "next/navigation";  // Import useRouter from 'next/navigation'
import { useEffect } from "react";  // Import useEffect to handle client-side logic

export default function Profile() {
  const { data: session } = useSession();
  const router = useRouter();

  // useEffect to handle redirection after the component has mounted
  useEffect(() => {
    if (session?.user?.role === "O") {
      router.push("/O_dashboard/MyRequests");  // Redirect to the organizer dashboard
    }
    else if (session?.user?.role === "A") {
      router.push("/A_dashboard/EventRequests");  // Redirect to the admin dashboard
    }
  }, [session, router]); // Dependency array to make sure it runs when session or router changes


async function fetchProfile(
  userId: number | null,
  api: ReturnType<typeof useApi>
): Promise<AccountResponse> {
  const res = await api<AccountResponse>(`/accounts/${userId}/`);

  if (!res || !res.ok) {
    throw new Error(res.error?.detail || `HTTP ${res.status}`);
  }

  return res.data! as AccountResponse;
}

export default function Profile() {
  const api = useApi();
  const { data: session, status } = useSession();
  const userId = session?.user.id;

  const {
    data: profile,
    isLoading,
    isError,
    error,
    isRefetching,
    refetch,
  } = useQuery<AccountResponse | null, Error>({
    queryKey: ["account", userId],
    queryFn: () => fetchProfile(userId!, api),
    enabled: !!userId && status === "authenticated",
    staleTime: 60_000, // cache for 60s
    retry: 1,
    refetchOnMount: "always",
  });

  return (
    <div className="not-lg:px-4 h-full grid auto-rows-[auto_1fr]">
      {isLoading ? (
        <div className="h-full flex justify-center items-center">
          <Loader />
        </div>
      ) : isError ? (
        <Oops
          onRetry={() => refetch()}
          isRetrying={isRefetching}
          details={error?.message}
        />
      ) : (
        <AccountProfile profile={profile!} />
      )}
    </div>
  );
}

const AccountProfile = ({ profile }: { profile: AccountResponse | null }) => {
  if (!profile) return null;

  const [isEditing, setIsEditing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarClear, setAvatarClear] = useState<boolean | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(
    profile.avatar || null
  );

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

  const handleCancel = (save: boolean = false) => {
    setIsEditing(!isEditing);
    if (!save) setAvatarPreview(profile.avatar);
    setAvatarFile(null);
    setAvatarClear(null);
  }

  return (
    <>
      <div className="grid lg:grid-cols-12 not-lg:grid-rows-12 justify-items-center lg:pb-6">
        <div className="lg:col-span-6 not-lg:row-span-6">
          <div className="relative">
            <div className="relative lg:h-48 lg:w-48 not-lg:h-32 not-lg:w-32 rounded-full bg-zinc-500 border border-border overflow-hidden">
              {isEditing ? (
                <>
                  {/* Avatar Upload Section */}
                  <input
                    ref={fileInputRef}
                    id="avatar-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute grid items-center justify-items-center w-full h-full bg-foreground/50"
                  >
                    <div className="w-10 h-10">
                      <SVG icon={"upload"} className={"stroke-background"} />
                    </div>
                  </button>
                </>
              ) : null}
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt="Profile avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="lg:border-24 not-lg:border-16 border-zinc-500">
                  <SVG icon={"user"} className={"fill-background "} />
                </div>
              )}
            </div>
            {isEditing ? (
              <button
                onClick={() => {
                  setAvatarFile(null);
                  setAvatarPreview(null);
                  setAvatarClear(true);
                }}
                className="absolute w-10 h-10 top-2/3 right-0 bg-background rounded-full border border-border p-2"
              >
                <SVG icon={"trash"} className={"stroke-foreground"} />
              </button>
            ) : null}
          </div>
        </div>
        <div className="lg:col-span-6 not-lg:row-span-6 lg:justify-self-start">
          <div className="grid auto-rows-auto lg:text-left mt-6">
            <p className="">
              {profile.first_name} {profile.last_name}
            </p>
            <p className="font-semibold text-3xl">{profile.display_name}</p>
            <p className="opacity-50 italic">
              Joined since {formatDate(profile.date_joined)}
            </p>
          </div>
        </div>
      </div>
      <div className="not-lg:row-span-4 w-full text-left h-full grid auto-rows-[auto_1fr_auto]">
        <div className="flex justify-between items-center border-secondary border-b pl-2 pr-2 pb-2">
          <p className="text-2xl font-semibold">Your Profile</p>
          <button
            onClick={() => handleCancel(false)}
            className="text-accent hover:underline text-sm font-medium"
          >
            {isEditing ? "Cancel" : "Edit Profile"}
          </button>
        </div>

        {isEditing ? (
          <ProfileUpdateForm
            profile={profile}
            onSuccess={() => handleCancel(true)}
            avatarFile={avatarFile}
            clearAvatar={avatarClear}
          />
        ) : (
          <div className="p-4 space-y-3">
            <div>
              <Label className="opacity-50">Display Name</Label>
              <p className="font-medium">{profile.display_name}</p>
            </div>
            <div>
              <Label className="opacity-50">First Name</Label>
              <p className="font-medium">{profile.first_name || "Not set"}</p>
            </div>
            <div>
              <Label className="opacity-50">Last Name</Label>
              <p className="font-medium">{profile.last_name || "Not set"}</p>
            </div>
            <div>
              <Label className="opacity-50">Email Address</Label>
              <p className="font-medium">{profile.email}</p>
            </div>
            <div>
              <Label className="opacity-50">Role</Label>
              <p className="font-medium">
                {profile.role === "U" ? "User" : profile.role === "O" ? "Organiser" : profile.role === "A" ? "Admin" : profile.role}
              </p>
            </div>
            {profile.organiser_profile?.organisation_name && (
              <div>
                <p className="text-sm opacity-70">Organisation Name</p>
                <p className="font-medium">
                  {profile.organiser_profile.organisation_name}
                </p>
              </div>
            )}
          </div>
        )}

        <button
          className="group/btn self-end relative block h-10 w-full rounded-md bg-destructive font-medium text-white duration-150 hover:opacity-75 selection:opacity-75 active:opacity-75 shadow-[0px_1px_0px_0px_#ffffff40_inset,0px_-1px_0px_0px_#ffffff40_inset] dark:shadow-[0px_1px_0px_0px_#27272a_inset,0px_-1px_0px_0px_#27272a_inset]"
          onClick={() => signOut({ callbackUrl: "/", redirect: false })}
        >
          Log Out →
        </button>
      </div>
    </>
  );
};
