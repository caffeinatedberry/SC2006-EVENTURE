"use client";
import SVG from "@/components/SVG";
import { useApi } from "@/lib/apiAuth";
import { formatDate } from "@/lib/utils";
import { Oops } from "@/components/ui/Oops";
import { Loader } from "@/components/ui/Loader";
import { useQuery } from "@tanstack/react-query";
import { signOut, useSession } from "next-auth/react";
import { AccountResponse } from "@/types/account.type";
import { ProfileUpdateForm } from "@/components/ProfileUpdateForm";
import { useState } from "react";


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
    refetchOnMount: 'always',
  });

  return (
    <div className="not-lg:px-4 h-full grid auto-rows-[auto_1fr]">
      {isLoading ? (
        <div className="h-full flex justify-center items-center">
          <Loader />
        </div>
      ) : isError ? (
        <Oops onRetry={() => refetch()} isRetrying={isRefetching} details={error?.message} />
      ) : (
        <AccountProfile profile={profile!} />
      )}
    </div>
  );
}

const AccountProfile = ({ profile }: { profile: AccountResponse | null }) => {
  const [isEditing, setIsEditing] = useState(false);

  if (!profile) return null;

  return (
    <>
      <div className="grid lg:grid-cols-12 not-lg:grid-rows-12 justify-items-center lg:pb-6">
        <div className="lg:col-span-6 not-lg:row-span-6">
          <div className="relative lg:h-48 lg:w-48 not-lg:h-32 not-lg:w-32 rounded-full bg-zinc-500 lg:border-24 not-lg:border-16 border-zinc-500 overflow-hidden">
            {profile.avatar ? (
              <img
                src={profile.avatar}
                alt="Profile avatar"
                className="w-full h-full object-cover"
              />
            ) : (
              <SVG icon={"user"} className={"fill-background"} />
            )}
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
      <div className="not-lg:row-span-4 w-full lg:text-left h-full grid auto-rows-[auto_1fr_auto]">
        <div className="flex justify-between items-center border-secondary border-b pl-2 pr-2 pb-2">
          <p className="text-2xl font-semibold">Your Profile</p>
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="text-accent hover:underline text-sm font-medium"
          >
            {isEditing ? "Cancel" : "Edit Profile"}
          </button>
        </div>
        
        {isEditing ? (
          <ProfileUpdateForm 
            profile={profile} 
            onSuccess={() => setIsEditing(false)} 
          />
        ) : (
          <div className="p-4 space-y-3">
            <div>
              <p className="text-sm opacity-70">Display Name</p>
              <p className="font-medium">{profile.display_name}</p>
            </div>
            <div>
              <p className="text-sm opacity-70">First Name</p>
              <p className="font-medium">{profile.first_name || "Not set"}</p>
            </div>
            <div>
              <p className="text-sm opacity-70">Last Name</p>
              <p className="font-medium">{profile.last_name || "Not set"}</p>
            </div>
            <div>
              <p className="text-sm opacity-70">Email Address</p>
              <p className="font-medium">{profile.email}</p>
            </div>
            <div>
              <p className="text-sm opacity-70">Role</p>
              <p className="font-medium">
                {profile.role === "U" ? "User" : profile.role === "O" ? "Organiser" : "Admin"}
              </p>
            </div>
            {profile.organiser_profile?.organisation_name && (
              <div>
                <p className="text-sm opacity-70">Organisation Name</p>
                <p className="font-medium">{profile.organiser_profile.organisation_name}</p>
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
