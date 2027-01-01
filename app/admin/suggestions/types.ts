export const statuses = ["Pending", "Shortlisted", "Added", "Declined"] as const;
export type Status = typeof statuses[number];
export type Entry = {
  id: string;
  name: string;
  url: string;
  note: string;
  submittedAt: string;
  status: Status;
  discord?: string;
};

export function isStatus(value: unknown): value is Status {
  return statuses.some(status => status === value);
}
