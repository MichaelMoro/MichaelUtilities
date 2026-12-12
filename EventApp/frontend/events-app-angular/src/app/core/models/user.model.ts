export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  role: UserRole;
  city?: string;
}

export enum UserRole {
  User = 0,
  Local = 1,
  Admin = 2
}