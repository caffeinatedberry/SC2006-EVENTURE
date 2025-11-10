export type UserProfile = {
  account: number;
};

export type OrganiserProfile = {
  account: number;
  organisation_name: string | null;
};

export type AccountResponse = {
  id: number;
  url: string;
  display_name: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  avatar: string | null;
  role: string;
  date_joined: string;
  user_profile?: UserProfile | null;
  organiser_profile?: OrganiserProfile | null;
};