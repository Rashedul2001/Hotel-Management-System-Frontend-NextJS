"use client";

import React, { useState, useEffect } from "react";
import { X, Loader2, UserPlus, Save, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createStaff,
  updateStaff,
  type StaffMember,
  type Department,
  type Designation,
} from "@/lib/staff-api";
import { toast } from "sonner";

interface StaffFormModalProps {
  open: boolean;
  onClose: () => void;
  staff?: StaffMember | null;
  departments: Department[];
  designations: Designation[];
  onSuccess: () => void;
}

export function StaffFormModal({
  open,
  onClose,
  staff,
  departments,
  designations,
  onSuccess,
}: StaffFormModalProps) {
  const isEdit = Boolean(staff);

  const [formData, setFormData] = useState({
    staffCode: "",
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    departmentId: "",
    designationId: "",
    employmentType: "Full-time",
    status: "Active",
    shift: "Morning (07:00 - 15:30)",
    salary: "",
    bonusAllowance: "0",
    deductions: "0",
    paymentMethod: "BankTransfer",
    bankName: "",
    bankAccountNumber: "",
    bankRoutingOrBranch: "",
    nationalId: "",
    taxId: "",
    hireDate: new Date().toISOString().split("T")[0],
    emergencyContact: "",
    emergencyPhone: "",
    address: "",
    notes: "",
    role: "Staff",
    password: "",
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (staff) {
        setFormData({
          staffCode: staff.staffCode || "",
          firstName: staff.firstName || "",
          lastName: staff.lastName || "",
          email: staff.email || "",
          phone: staff.phone || "",
          departmentId: staff.departmentId || "",
          designationId: staff.designationId || "",
          employmentType: staff.employmentType || "Full-time",
          status: staff.status || "Active",
          shift: staff.shift || "Morning (07:00 - 15:30)",
          salary: staff.salary ? staff.salary.toString() : "",
          bonusAllowance: staff.bonusAllowance != null ? staff.bonusAllowance.toString() : "0",
          deductions: staff.deductions != null ? staff.deductions.toString() : "0",
          paymentMethod: staff.paymentMethod || "BankTransfer",
          bankName: staff.bankName || "",
          bankAccountNumber: staff.bankAccountNumber || "",
          bankRoutingOrBranch: staff.bankRoutingOrBranch || "",
          nationalId: staff.nationalId || "",
          taxId: staff.taxId || "",
          hireDate: staff.hireDate ? staff.hireDate.split("T")[0] : new Date().toISOString().split("T")[0],
          emergencyContact: staff.emergencyContact || "",
          emergencyPhone: staff.emergencyPhone || "",
          address: staff.address || "",
          notes: staff.notes || "",
          role: "Staff",
          password: "",
        });
      } else {
        setFormData({
          staffCode: "",
          firstName: "",
          lastName: "",
          email: "",
          phone: "",
          departmentId: departments[0]?.id || "",
          designationId: designations[0]?.id || "",
          employmentType: "Full-time",
          status: "Active",
          shift: "Morning (07:00 - 15:30)",
          salary: "",
          bonusAllowance: "0",
          deductions: "0",
          paymentMethod: "BankTransfer",
          bankName: "",
          bankAccountNumber: "",
          bankRoutingOrBranch: "",
          nationalId: "",
          taxId: "",
          hireDate: new Date().toISOString().split("T")[0],
          emergencyContact: "",
          emergencyPhone: "",
          address: "",
          notes: "",
          role: "Staff",
          password: "",
        });
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, [staff, open, departments, designations]);

  if (!open) return null;

  const filteredDesignations = formData.departmentId
    ? designations.filter((d) => !d.departmentId || d.departmentId === formData.departmentId)
    : designations;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim() || !formData.phone.trim()) {
      toast.error("Please fill in all required fields (First name, Last name, Email, Phone).");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        staffCode: formData.staffCode.trim() || undefined,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        departmentId: formData.departmentId || undefined,
        designationId: formData.designationId || undefined,
        employmentType: formData.employmentType,
        status: formData.status,
        shift: formData.shift,
        salary: formData.salary ? parseFloat(formData.salary) : undefined,
        bonusAllowance: formData.bonusAllowance ? parseFloat(formData.bonusAllowance) : 0,
        deductions: formData.deductions ? parseFloat(formData.deductions) : 0,
        paymentMethod: formData.paymentMethod,
        bankName: formData.bankName.trim() || undefined,
        bankAccountNumber: formData.bankAccountNumber.trim() || undefined,
        bankRoutingOrBranch: formData.bankRoutingOrBranch.trim() || undefined,
        nationalId: formData.nationalId.trim() || undefined,
        taxId: formData.taxId.trim() || undefined,
        hireDate: formData.hireDate ? new Date(formData.hireDate).toISOString() : undefined,
        emergencyContact: formData.emergencyContact.trim() || undefined,
        emergencyPhone: formData.emergencyPhone.trim() || undefined,
        address: formData.address.trim() || undefined,
        notes: formData.notes.trim() || undefined,
        ...(isEdit ? {} : { role: formData.role, password: formData.password.trim() || undefined }),
      };

      if (isEdit && staff) {
        await updateStaff(staff.id, payload);
        toast.success(`Staff member ${formData.firstName} ${formData.lastName} updated successfully.`);
      } else {
        const res = await createStaff(payload);
        toast.success(`Staff member created (${res.staffCode}).`);
      }
      onSuccess();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save staff record.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-card border border-border shadow-2xl p-6">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-primary/10 text-primary">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                {isEdit ? `Edit Staff Member (${staff?.staffCode})` : "Add New Staff Member"}
              </h3>
              <p className="text-xs text-muted-foreground">
                {isEdit ? "Update employee profile, role assignments, and shift details." : "Register an employee into the hotel staff directory."}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Personal Info */}
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Personal Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Staff Code (Optional)</label>
                <Input
                  placeholder="Auto-generated (e.g. STF-1014)"
                  value={formData.staffCode}
                  onChange={(e) => setFormData({ ...formData, staffCode: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">First Name *</label>
                <Input
                  required
                  placeholder="e.g. Liam"
                  value={formData.firstName}
                  onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Last Name *</label>
                <Input
                  required
                  placeholder="e.g. Chowdhury"
                  value={formData.lastName}
                  onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Work Email *</label>
                <Input
                  required
                  type="email"
                  placeholder="name@velora.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Phone Number *</label>
                <Input
                  required
                  placeholder="+880 1700-000000"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Department & Role */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Organization & Position
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Department</label>
                <select
                  value={formData.departmentId}
                  onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="">Select Department...</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Designation / Title</label>
                <select
                  value={formData.designationId}
                  onChange={(e) => setFormData({ ...formData, designationId: e.target.value })}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="">Select Designation...</option>
                  {filteredDesignations.map((dg) => (
                    <option key={dg.id} value={dg.id}>
                      {dg.title} {dg.level ? `(${dg.level})` : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Employment Type</label>
                <select
                  value={formData.employmentType}
                  onChange={(e) => setFormData({ ...formData, employmentType: e.target.value })}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Intern">Intern</option>
                  <option value="Seasonal">Seasonal</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Employment Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Probation">Probation</option>
                  <option value="Suspended">Suspended</option>
                  <option value="Terminated">Terminated</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Shift Schedule</label>
                <select
                  value={formData.shift}
                  onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="Morning (7:00 AM - 3:30 PM)">Morning (7:00 AM - 3:30 PM)</option>
                  <option value="Evening (3:00 PM - 11:30 PM)">Evening (3:00 PM - 11:30 PM)</option>
                  <option value="Night (11:00 PM - 7:30 AM)">Night (11:00 PM - 7:30 AM)</option>
                  <option value="General (9:00 AM - 6:00 PM)">General (9:00 AM - 6:00 PM)</option>
                  <option value="Flexible">Flexible / On-Call</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Base Salary (BDT)</label>
                <Input
                  type="number"
                  placeholder="e.g. 45000"
                  value={formData.salary}
                  onChange={(e) => setFormData({ ...formData, salary: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Bonus Allowance (BDT)</label>
                <Input
                  type="number"
                  placeholder="0"
                  value={formData.bonusAllowance}
                  onChange={(e) => setFormData({ ...formData, bonusAllowance: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Monthly Deductions</label>
                <Input
                  type="number"
                  placeholder="0"
                  value={formData.deductions}
                  onChange={(e) => setFormData({ ...formData, deductions: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Hire Date</label>
                <Input
                  type="date"
                  value={formData.hireDate}
                  onChange={(e) => setFormData({ ...formData, hireDate: e.target.value })}
                />
              </div>
            </div>
          </div>

          {/* Payroll, Banking & Portal Credentials */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Payroll, Banking &amp; Portal Account Sync
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Salary Payment Method</label>
                <select
                  value={formData.paymentMethod}
                  onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="BankTransfer">Bank Transfer</option>
                  <option value="Cash">Cash Envelope</option>
                  <option value="MobileBanking">Mobile Banking (bKash/Nagad)</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Bank / Wallet Name</label>
                <Input
                  placeholder="e.g. BRAC Bank / bKash"
                  value={formData.bankName}
                  onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Account / Wallet Number</label>
                <Input
                  placeholder="Account # or Phone"
                  value={formData.bankAccountNumber}
                  onChange={(e) => setFormData({ ...formData, bankAccountNumber: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Branch / Routing No.</label>
                <Input
                  placeholder="e.g. Savar Branch"
                  value={formData.bankRoutingOrBranch}
                  onChange={(e) => setFormData({ ...formData, bankRoutingOrBranch: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">National ID / Passport</label>
                <Input
                  placeholder="NID number"
                  value={formData.nationalId}
                  onChange={(e) => setFormData({ ...formData, nationalId: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">TIN / Tax ID</label>
                <Input
                  placeholder="Tax ID"
                  value={formData.taxId}
                  onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                />
              </div>
              {!isEdit && (
                <>
                  <div>
                    <label className="text-xs font-medium text-foreground mb-1 block">Portal Access Role</label>
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-primary"
                    >
                      <option value="Staff">Staff (Department Employee)</option>
                      <option value="FrontDeskManager">FrontDeskManager</option>
                      <option value="HotelServiceManager">HotelServiceManager</option>
                      <option value="RestaurantManager">RestaurantManager</option>
                      <option value="FinanceManager">FinanceManager</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-foreground mb-1 block">Initial Password (Optional)</label>
                    <Input
                      type="password"
                      placeholder="Default: VeloraStaff@2026"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Emergency & Address */}
          <div className="pt-2 border-t border-border">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Emergency Contact & Address
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Emergency Contact Name & Relation</label>
                <Input
                  placeholder="e.g. Nasrin (Spouse)"
                  value={formData.emergencyContact}
                  onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground mb-1 block">Emergency Phone Number</label>
                <Input
                  placeholder="+880 1700-000000"
                  value={formData.emergencyPhone}
                  onChange={(e) => setFormData({ ...formData, emergencyPhone: e.target.value })}
                />
              </div>
            </div>

            <div className="mt-3">
              <label className="text-xs font-medium text-foreground mb-1 block">Residential Address</label>
              <Input
                placeholder="House, Road, Area, City"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>

            <div className="mt-3">
              <label className="text-xs font-medium text-foreground mb-1 block">Internal HR Notes</label>
              <Textarea
                rows={2}
                placeholder="Certifications, performance notes, background check verification..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="gap-2">
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : isEdit ? (
                <>
                  <Save className="w-4 h-4" />
                  Save Changes
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Create Staff Member
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
