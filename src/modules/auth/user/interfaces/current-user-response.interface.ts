export interface CurrentUserResponse {
  id: string;
  userCode: string;

  firstName: string;
  lastName: string | null;
  displayName: string | null;

  email: string | null;
  phoneNumber: string | null;

  avatarUrl: string | null;
  gender: string | null;
  dateOfBirth: string | null;

  status: string;

  role: {
    id: string;
    name: string;
  };
}