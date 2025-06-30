import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { StaffProfile } from "@/api/types";
import { Dialog } from "@/components/ui/dialog";

async function fetchStaff(): Promise<StaffProfile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, first_name, last_name, staff_role, employment_status, hire_date, termination_date")
  if (error) throw error;
  // You may need to map/transform data to match StaffProfile if your schema differs
  return data as unknown as StaffProfile[];
}

function StaffCreateForm({ onCreated }: { onCreated: () => void }) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [staffRole, setStaffRole] = useState("waiter");
  const [hireDate, setHireDate] = useState("");
  const [status, setStatus] = useState("active");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    // Unique email validation
    const { data: existing, error: checkError } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();
    if (checkError) {
      setError(checkError.message);
      setLoading(false);
      return;
    }
    if (existing) {
      setError("A staff member with this email already exists.");
      setLoading(false);
      return;
    }
    // You may need to provide required fields like 'email' and 'id' depending on your schema
    const { error: insertError } = await supabase.from("profiles").insert({
      first_name: firstName,
      last_name: lastName,
      staff_role: staffRole,
      employment_status: status,
      hire_date: hireDate,
      role: "staff",
      email,
      id: undefined,
    });
    setLoading(false);
    if (insertError) setError(insertError.message);
    else {
      setFirstName(""); setLastName(""); setHireDate(""); setStaffRole("waiter"); setStatus("active"); setEmail("");
      onCreated();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mb-6 p-4 border rounded">
      <h2 className="font-semibold mb-2">Add New Staff</h2>
      <div className="flex flex-wrap gap-2">
        <input required value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="First Name" className="border px-2 py-1" />
        <input required value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Last Name" className="border px-2 py-1" />
        <input required value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" className="border px-2 py-1" type="email" />
        <input required type="date" value={hireDate} onChange={e => setHireDate(e.target.value)} className="border px-2 py-1" />
        <select value={staffRole} onChange={e => setStaffRole(e.target.value as StaffProfile["staff_role"])} className="border px-2 py-1">
          <option value="waiter">Waiter</option>
          <option value="chef">Chef</option>
          <option value="manager">Manager</option>
          <option value="host">Host</option>
          <option value="bartender">Bartender</option>
          <option value="cleaner">Cleaner</option>
          <option value="other">Other</option>
        </select>
        <select value={status} onChange={e => setStatus(e.target.value as StaffProfile["employment_status"])} className="border px-2 py-1">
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

function StaffEditForm({ member, onUpdated, onClose }: { member: StaffProfile, onUpdated: () => void, onClose: () => void }) {
  const [firstName, setFirstName] = useState(member.first_name || "");
  const [lastName, setLastName] = useState(member.last_name || "");
  const [staffRole, setStaffRole] = useState(member.staff_role || "waiter");
  const [hireDate, setHireDate] = useState(member.hire_date || "");
  const [status, setStatus] = useState(member.employment_status || "active");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.from("profiles").update({
      first_name: firstName,
      last_name: lastName,
      staff_role: staffRole,
      employment_status: status,
      hire_date: hireDate,
    }).eq("id", member.id);
    setLoading(false);
    if (error) setError(error.message);
    else {
      onUpdated();
      onClose();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <input required value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="First Name" className="border px-2 py-1" />
      <input required value={lastName} onChange={e => setLastName(e.target.value)} placeholder="Last Name" className="border px-2 py-1" />
      <input required type="date" value={hireDate} onChange={e => setHireDate(e.target.value)} className="border px-2 py-1" />
      <select value={staffRole} onChange={e => setStaffRole(e.target.value as StaffProfile["staff_role"])} className="border px-2 py-1">
        <option value="waiter">Waiter</option>
        <option value="chef">Chef</option>
        <option value="manager">Manager</option>
        <option value="host">Host</option>
        <option value="bartender">Bartender</option>
        <option value="cleaner">Cleaner</option>
        <option value="other">Other</option>
      </select>
      <select value={status} onChange={e => setStatus(e.target.value as StaffProfile["employment_status"])} className="border px-2 py-1">
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
        <option value="terminated">Terminated</option>
      </select>
      <button type="submit" disabled={loading} className="px-3 py-1 bg-blue-600 text-white rounded">{loading ? "Saving..." : "Save Changes"}</button>
      <button type="button" onClick={onClose} className="ml-2 px-3 py-1 bg-gray-300 rounded">Cancel</button>
      {error && <div className="text-red-600 mt-2">{error}</div>}
    </form>
  );
}

export default function StaffPage() {
  const { data: staff, isLoading, error, refetch } = useQuery({
    queryKey: ["staff"],
    queryFn: fetchStaff,
  });
  const [editMember, setEditMember] = useState<StaffProfile | null>(null);
  const [deleteMember, setDeleteMember] = useState<StaffProfile | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleDelete() {
    if (!deleteMember) return;
    setDeleteLoading(true);
    setDeleteError(null);
    const { error } = await supabase.from("profiles").delete().eq("id", deleteMember.id);
    setDeleteLoading(false);
    if (error) setDeleteError(error.message);
    else {
      setDeleteMember(null);
      refetch();
    }
  }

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
            <th className="border px-2 py-1">Actions</th>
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
                <td className="border px-2 py-1">
                  <button className="text-blue-600 mr-2" onClick={() => setEditMember(member)}>Edit</button>
                  <button className="text-red-600" onClick={() => setDeleteMember(member)}>Delete</button>
                </td>
              </tr>
            ))
          ) : (
            <tr><td colSpan={6} className="text-center py-4">No staff found.</td></tr>
          )}
        </tbody>
      </table>
      {/* Edit Modal */}
      {editMember && (
        <Dialog open={true} onOpenChange={() => setEditMember(null)}>
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-30 z-50">
            <div className="bg-white p-6 rounded shadow-lg w-full max-w-md">
              <h2 className="font-bold mb-2">Edit Staff</h2>
              <StaffEditForm member={editMember} onUpdated={refetch} onClose={() => setEditMember(null)} />
            </div>
          </div>
        </Dialog>
      )}
      {/* Delete Confirmation */}
      {deleteMember && (
        <Dialog open={true} onOpenChange={() => setDeleteMember(null)}>
          <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-30 z-50">
            <div className="bg-white p-6 rounded shadow-lg w-full max-w-sm">
              <h2 className="font-bold mb-2">Delete Staff</h2>
              <p>Are you sure you want to delete {deleteMember.first_name} {deleteMember.last_name}?</p>
              {deleteError && <div className="text-red-600 mt-2">{deleteError}</div>}
              <div className="flex gap-2 mt-4">
                <button className="px-3 py-1 bg-red-600 text-white rounded" onClick={handleDelete} disabled={deleteLoading}>{deleteLoading ? "Deleting..." : "Delete"}</button>
                <button className="px-3 py-1 bg-gray-300 rounded" onClick={() => setDeleteMember(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
