export type Profile = {
  id: string;
  full_name: string | null;
  role: "teacher" | "admin";
};

export type SchoolClass = {
  id: string;
  name: string;
  teacher_id: string;
};

export type Student = {
  id: string;
  class_id: string;
  name: string;
  position: number;
};

export type PhoneSession = {
  id: string;
  class_id: string;
  session_date: string;
  closed: boolean;
};

export type PhoneSlot = {
  id: string;
  session_id: string;
  student_id: string | null;
  position: number;
  phone_in: boolean;
};
