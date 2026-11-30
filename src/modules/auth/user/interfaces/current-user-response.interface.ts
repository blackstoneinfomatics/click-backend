export interface CurrentUserResponse {
  id: string;
  firstName: string;
  lastName: string | null;
  displayName: string | null;
  email: string | null;
  phoneNumber: string | null;
  avatarUrl: string | null;
  status: string;
  dateOfBirth: string | null;
  role: {
    id: string;
    name: string;
  };
}