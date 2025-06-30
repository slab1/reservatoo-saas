import React from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { StaffProfile, StaffRole } from "@/api/types";
import { Link } from "react-router-dom";

async function fetchStaff(): Promise<StaffProfile[]> {
    const { data, error } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, staff_role, employment_status, hire_date, termination_date, created_at, updated_at");

    if (error) {
        console.error("Supabase error:", error.message);
        return [];
    }
    if (!data) return [];
    return data as unknown as StaffProfile[];
}

export default function StaffDashboard() {
    const { data: staff = [], isLoading, error } = useQuery({
        queryKey: ["staff-dashboard"],
        queryFn: fetchStaff,
    });

    // Count by role and status
    const roleCounts: Record<StaffRole, number> = {
        waiter: 0,
        chef: 0,
        manager: 0,
        host: 0,
        bartender: 0,
        cleaner: 0,
        other: 0,
    };
    const statusCounts = {
        active: 0,
        inactive: 0,
        terminated: 0,
    };

    staff.forEach((member) => {
        if (member.staff_role && roleCounts[member.staff_role as StaffRole] !== undefined) {
            roleCounts[member.staff_role as StaffRole]++;
        }
        if (member.employment_status && statusCounts[member.employment_status] !== undefined) {
            statusCounts[member.employment_status]++;
        }
    });

    // Recent hires (last 5)
    const recentHires = [...staff]
        .filter((m) => m.hire_date)
        .sort((a, b) => (b.hire_date || "").localeCompare(a.hire_date || ""))
        .slice(0, 5);

    return (
        <div className="p-8">
            <h1 className="text-2xl font-bold mb-4">Staff System Dashboard</h1>
            <div className="mb-6">
                <Link
                    to="/staff"
                    className="inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                    View All Staff
                </Link>
            </div>

            {isLoading && <div>Loading staff data...</div>}
            {error && <div className="text-red-600">Error loading staff data.</div>}

            {!isLoading && !error && (
                <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
                        {/* Total Staff */}
                        <div className="bg-white rounded shadow p-4">
                            <h2 className="font-semibold mb-2">Total Staff</h2>
                            <div className="text-3xl font-bold">{staff.length}</div>
                        </div>
                        {/* By Role */}
                        <div className="bg-white rounded shadow p-4">
                            <h2 className="font-semibold mb-2">By Role</h2>
                            <ul>
                                {Object.entries(roleCounts).map(([role, count]) => (
                                    <li key={role}>
                                        <span className="capitalize">{role}</span>: {count}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        {/* By Status */}
                        <div className="bg-white rounded shadow p-4">
                            <h2 className="font-semibold mb-2">By Status</h2>
                            <ul>
                                {Object.entries(statusCounts).map(([status, count]) => (
                                    <li key={status}>
                                        <span className="capitalize">{status}</span>: {count}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    <div className="bg-white rounded shadow p-4">
                        <h2 className="font-semibold mb-4">Recent Hires</h2>
                        <table className="w-full text-left">
                            <thead>
                                <tr>
                                    <th className="py-2">Name</th>
                                    <th className="py-2">Role</th>
                                    <th className="py-2">Hire Date</th>
                                    <th className="py-2">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentHires.map((member) => (
                                    <tr key={member.id}>
                                        <td className="py-1">{member.first_name} {member.last_name}</td>
                                        <td className="py-1 capitalize">{member.staff_role}</td>
                                        <td className="py-1">{member.hire_date}</td>
                                        <td className="py-1 capitalize">{member.employment_status}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </div>
    );
}