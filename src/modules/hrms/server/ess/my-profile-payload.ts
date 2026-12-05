import type { ProfileDto } from "@/server/services/employee-profile-service";
export type MyProfilePayload = {
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
    department: string | null;
    jobTitle: string | null;
    manager: string | null;
    hireDate: Date | null;
    employmentType: string | null;
    workLocation: string | null;
  } | null;
  profile: ProfileDto;
};

export declare function buildMyProfilePayload(employeeId: string): Promise<MyProfilePayload>;
