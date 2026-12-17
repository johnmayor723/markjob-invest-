export interface Job {
  id: string; slug: string; title: string; department: string; location: string; type: string; summary: string; description?: string;
  status?: string; closesAt: string | null; createdAt: string; applications?: number; newApplications?: number;
}
export const JOB_TYPES: [string, string][] = [["FULL_TIME", "Full-time"], ["PART_TIME", "Part-time"], ["CONTRACT", "Contract"], ["INTERNSHIP", "Internship"]];
export const APP_STATUSES: [string, string][] = [["RECEIVED", "Received"], ["SHORTLISTED", "Shortlisted"], ["INTERVIEW", "Interview"], ["OFFER", "Offer"], ["HIRED", "Hired"], ["REJECTED", "Rejected"]];
