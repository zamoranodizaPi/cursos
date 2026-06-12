export type UserRole = "admin" | "instructor" | "student";

export type CourseStatus = "draft" | "published" | "archived";

export type CourseDto = {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  category?: string | null;
  difficulty: "basic" | "intermediate" | "advanced";
  durationMinutes: number;
  status: CourseStatus;
  enrollmentCount: number;
};

export type AuthSessionDto = {
  accessToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
};
