import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { StaffProfile } from "@/api/types";

async function fetchStaff(): Promise<StaffProfile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, staff_role, employment_status, hire_date, termination_date")
    .eq("staff_role", "staff");
  if (error) throw error;
  // You may need to map/transform data to match StaffProfile if your schema differs
  return data as unknown as StaffProfile[];
}

function StaffCreateForm({ onCreated }: { onCreated: () => void }) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [staffRole, setStaffRole] = useState("waiter");
  const [hireDate, setHireDate] = useState("");
  const [status, setStatus] = useState("active");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    // You may need to provide required fields like 'email' and 'id' depending on your schema
    const { error } = await supabase.from("profiles").insert({
      first_name: firstName,
      last_name: lastName,
      staff_role: staffRole,
      employment_status: status,
      hire_date: hireDate,
      role: "staff",
      email: "",
      id: "",
    });
    setLoading(false);
    if (error) setError(error.message);
    else {
      setFirstName(""); setLastName(""); setHireDate(""); setStaffRole("waiter"); setStatus("active");
      onCreated();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mb-6 p-4 border rounded">
      <h2 className="font-semibold mb-2">Add New Staff</h2>
      <div className="flex flex-wrap gap-2">
        <input required value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="First Name" className="border px-2 py-1" />
        <input required value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Last Name" className="border px-2 py-1" />
        <input required type="date" value={hireDate} onChange={e => setHireDate(e.target.value)} className="border px-2 py-1" />
        <select value={staffRole} onChange={e => setStaffRole(e.target.value)} className="border px-2 py-1">
          <option value="waiter">Waiter</option>
          <option value="chef">Chef</option>
          <option value="manager">Manager</option>
          <option value="host">Host</option>
          <option value="bartender">Bartender</option>
          <option value="cleaner">Cleaner</option>
          <option value="other">Other</option>
        </select>
        <select value={status} onChange={e => setStatus(e.target.value)} className="border px-2 py-1">
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="terminated">Terminated</option>
        </select>
        <button type="submit" disabled={loading} className="px-3 py-1 bg-blue-600 text-white rounded">{loading ? "Adding..." : "Add Staff"}</button>
      </div>
      {error && <div className="text-red-600 mt-2">{error}</div>}
    </form>
  );
}

export default function StaffPage() {
  const { data: staff, isLoading, error, refetch } = useQuery({
    queryKey: ["staff"],
    queryFn: fetchStaff,
  });

  if (isLoading) return <div>Loading staff...</div>;
  if (error) return <div>Error loading staff: {(error as Error).message}</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Staff Members</h1>
      <StaffCreateForm onCreated={refetch} />
      <table className="min-w-full border">
        <thead>
          <tr>
            <th className="border px-2 py-1">Name</th>
            <th className="border px-2 py-1">Role</th>
            <th className="border px-2 py-1">Status</th>
            <th className="border px-2 py-1">Hire Date</th>
            <th className="border px-2 py-1">Termination Date</th>
          </tr>
        </thead>
        <tbody>
          {staff && staff.length > 0 ? (
            staff.map((member) => (
              <tr key={member.id}>
                <td className="border px-2 py-1">{member.first_name} {member.last_name}</td>
                <td className="border px-2 py-1">{member.staff_role}</td>
                <td className="border px-2 py-1">{member.employment_status}</td>
                <td className="border px-2 py-1">{member.hire_date}</td>
                <td className="border px-2 py-1">{member.termination_date || '-'}</td>
              </tr>
            ))
          ) : (
            <tr><td colSpan={5} className="text-center py-4">No staff found.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
