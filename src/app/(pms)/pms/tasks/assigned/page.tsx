"use client";

import { useCallback, useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  UserCheck,
} from "lucide-react";
import { useAuth } from "@/providers/AuthContext";
import { formatBdDateTime } from "@/lib/date-utils";
import { isManagerRole } from "@/lib/role-utils";
import {
  createStaffTask,
  deleteStaffTask,
  getAssignableStaff,
  getAssignedTasks,
  getManagedTasks,
  updateStaffTaskStatus,
  type AssignableStaffUser,
  type StaffTaskItem,
} from "@/lib/tasks-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AppSelect } from "@/components/ui/app-select";
import { IsoDateTimePicker } from "@/components/ui/date-picker";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { toast } from "sonner";

type AssignTaskFormValues = {
  title: string;
  description: string;
  priority: string;
  category: string;
  assignedToUserId: string;
  dueAt: string;
};

const TASK_PRIORITY_OPTIONS = [
  { value: "Normal", label: "Normal" },
  { value: "High", label: "High" },
  { value: "Urgent", label: "Urgent" },
  { value: "Low", label: "Low" },
];

const TASK_CATEGORY_OPTIONS = [
  { value: "General", label: "General" },
  { value: "FrontDesk", label: "FrontDesk" },
  { value: "Housekeeping", label: "Housekeeping" },
  { value: "Maintenance", label: "Maintenance" },
  { value: "Restaurant", label: "Restaurant" },
  { value: "Finance", label: "Finance" },
];

export default function AssignedTasksPage() {
  const { user } = useAuth();
  const canManageTasks = isManagerRole(user?.roles ?? []);

  const [tab, setTab] = useState<"mine" | "team">("mine");
  const [statusFilter, setStatusFilter] = useState("all");
  const [myTasks, setMyTasks] = useState<StaffTaskItem[]>([]);
  const [teamTasks, setTeamTasks] = useState<StaffTaskItem[]>([]);
  const [staffOptions, setStaffOptions] = useState<AssignableStaffUser[]>([]);
  const [loading, setLoading] = useState(true);

  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deletingTask, setDeletingTask] = useState(false);

  const form = useForm<AssignTaskFormValues>({
    defaultValues: {
      title: "",
      description: "",
      priority: "Normal",
      category: "General",
      assignedToUserId: "",
      dueAt: "",
    },
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [mine, managed, staff] = await Promise.all([
        getAssignedTasks(statusFilter),
        canManageTasks ? getManagedTasks(statusFilter) : Promise.resolve([]),
        canManageTasks ? getAssignableStaff() : Promise.resolve([]),
      ]);
      setMyTasks(Array.isArray(mine) ? mine : []);
      setTeamTasks(Array.isArray(managed) ? managed : []);
      setStaffOptions(Array.isArray(staff) ? staff : []);
      if (staff.length > 0 && !form.getValues("assignedToUserId")) {
        form.setValue("assignedToUserId", staff[0].userId);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, canManageTasks, form]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(t);
  }, [loadData]);

  const handleStatusChange = async (task: StaffTaskItem, nextStatus: string) => {
    try {
      await updateStaffTaskStatus(task.id, nextStatus);
      toast.success(`Task marked as ${nextStatus}`);
      window.dispatchEvent(new Event("velora:notifications-updated"));
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const handleCreateTask = async (values: AssignTaskFormValues) => {
    if (!values.title.trim() || !values.assignedToUserId) {
      toast.error("Task title and assignee are required.");
      return;
    }
    try {
      setSubmitting(true);
      await createStaffTask({
        title: values.title.trim(),
        description: values.description.trim() || undefined,
        category: values.category,
        priority: values.priority,
        assignedToUserId: values.assignedToUserId,
        dueAt: values.dueAt ? new Date(values.dueAt).toISOString() : undefined,
      });
      toast.success("Task assigned and staff member notified!");
      setAssignModalOpen(false);
      form.reset({
        title: "",
        description: "",
        priority: "Normal",
        category: "General",
        assignedToUserId: staffOptions[0]?.userId || "",
        dueAt: "",
      });
      window.dispatchEvent(new Event("velora:notifications-updated"));
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to assign task");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTask = (id: string) => {
    setDeleteTargetId(id);
  };

  const confirmDeleteTask = async () => {
    if (!deleteTargetId) return;
    try {
      setDeletingTask(true);
      await deleteStaffTask(deleteTargetId);
      toast.success("Task removed.");
      window.dispatchEvent(new Event("velora:notifications-updated"));
      setDeleteTargetId(null);
      await loadData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to remove task");
    } finally {
      setDeletingTask(false);
    }
  };

  const safeMyTasks = Array.isArray(myTasks) ? myTasks : [];
  const safeTeamTasks = Array.isArray(teamTasks) ? teamTasks : [];
  const displayed = tab === "mine" ? safeMyTasks : safeTeamTasks;
  const openCount = safeMyTasks.filter((t) => t.status !== "Done" && t.status !== "Cancelled").length;

  const staffSelectOptions = [
    { value: "", label: "Select staff member..." },
    ...staffOptions.map((s) => ({
      value: s.userId,
      label: `${s.fullName} — ${s.departmentName || "Hotel Staff"} (${s.email})`,
    })),
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary mb-1">
            <ClipboardCheck className="h-4 w-4" /> Operational Task Board
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Assigned Tasks
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Track tasks assigned to you, update completion progress yourself, and (for managers) delegate tasks to department staff.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadData} disabled={loading} className="rounded-xl gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </Button>
          {canManageTasks && (
            <Button size="sm" onClick={() => setAssignModalOpen(true)} className="rounded-xl gap-1.5">
              <Plus className="w-3.5 h-3.5" /> Assign Task to Staff
            </Button>
          )}
        </div>
      </div>

      {/* Tabs & Status filter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-card border border-border rounded-2xl p-3">
        <Tabs value={tab} onValueChange={(v) => setTab(v as "mine" | "team")}>
          <TabsList className="h-auto bg-transparent p-0 flex items-center gap-2">
            <TabsTrigger
              value="mine"
              className="h-auto flex-none px-4 py-1.5 rounded-xl text-xs font-bold text-muted-foreground hover:bg-muted data-active:bg-primary data-active:text-primary-foreground dark:data-active:bg-primary dark:data-active:text-primary-foreground"
            >
              My Assigned Tasks ({openCount} active)
            </TabsTrigger>
            {canManageTasks && (
              <TabsTrigger
                value="team"
                className="h-auto flex-none px-4 py-1.5 rounded-xl text-xs font-bold text-muted-foreground hover:bg-muted data-active:bg-primary data-active:text-primary-foreground dark:data-active:bg-primary dark:data-active:text-primary-foreground"
              >
                Department Delegations ({teamTasks.length})
              </TabsTrigger>
            )}
          </TabsList>
        </Tabs>

        <Tabs value={statusFilter} onValueChange={setStatusFilter}>
          <TabsList className="h-auto bg-transparent p-0 flex items-center gap-1.5 flex-wrap">
            {["all", "Pending", "InProgress", "Done"].map((s) => (
              <TabsTrigger
                key={s}
                value={s}
                className="h-auto flex-none px-3 py-1 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-muted data-active:bg-accent data-active:text-accent-foreground"
              >
                {s === "all" ? "All" : s}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {loading ? (
        <div className="py-16 flex justify-center text-muted-foreground text-sm">
          <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading tasks...
        </div>
      ) : displayed.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          No tasks found for the current view.
        </div>
      ) : (
        <div className="space-y-3">
          {displayed.map((task) => {
            const isDone = task.status === "Done";
            return (
              <div
                key={task.id}
                className="rounded-2xl border border-border bg-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        task.priority === "Urgent"
                          ? "bg-rose-500/15 text-rose-600"
                          : task.priority === "High"
                            ? "bg-amber-500/15 text-amber-600"
                            : "bg-blue-500/15 text-blue-600"
                      }`}
                    >
                      {task.priority}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-muted text-muted-foreground">
                      {task.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isDone
                          ? "bg-emerald-500/15 text-emerald-600"
                          : task.status === "InProgress"
                            ? "bg-indigo-500/15 text-indigo-600"
                            : "bg-amber-500/15 text-amber-600"
                      }`}
                    >
                      {task.status}
                    </span>
                  </div>

                  <h3 className={`text-sm font-bold ${isDone ? "line-through text-muted-foreground" : "text-foreground"}`}>
                    {task.title}
                  </h3>
                  {task.description && (
                    <p className="text-xs text-muted-foreground">{task.description}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground pt-1">
                    <span className="flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5 text-primary" />
                      Assigned to: <strong>{task.assignedToName || "Staff"}</strong>
                    </span>
                    <span>By: {task.assignedByName || "Manager"}</span>
                    {task.dueAt && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> Due: {formatBdDateTime(task.dueAt)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {task.status === "Pending" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleStatusChange(task, "InProgress")}
                      className="rounded-xl text-xs"
                    >
                      Start Task
                    </Button>
                  )}
                  {!isDone && (
                    <Button
                      size="sm"
                      onClick={() => handleStatusChange(task, "Done")}
                      className="rounded-xl text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mark Done
                    </Button>
                  )}
                  {canManageTasks && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDeleteTask(task.id)}
                      className="rounded-xl h-8 w-8 p-0 text-destructive"
                      title="Delete Task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={assignModalOpen} onOpenChange={setAssignModalOpen}>
        <DialogContent className="sm:max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle>Assign Task to Department Staff</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(handleCreateTask)} className="space-y-4 text-xs pt-2">
            <div>
              <label className="font-semibold text-foreground mb-1 block">Task Title *</label>
              <Input
                required
                placeholder="e.g. Deep clean Presidential Suite 501"
                {...form.register("title", { required: true })}
              />
            </div>

            <div>
              <label className="font-semibold text-foreground mb-1 block">Assign To Staff Member *</label>
              <Controller
                control={form.control}
                name="assignedToUserId"
                render={({ field }) => (
                  <AppSelect
                    value={field.value}
                    onValueChange={field.onChange}
                    options={staffSelectOptions}
                    className="h-9 rounded-md px-3 text-xs"
                    required
                  />
                )}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-foreground mb-1 block">Priority</label>
                <Controller
                  control={form.control}
                  name="priority"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={field.onChange}
                      options={TASK_PRIORITY_OPTIONS}
                      className="h-9 rounded-md px-3 text-xs"
                    />
                  )}
                />
              </div>
              <div>
                <label className="font-semibold text-foreground mb-1 block">Category</label>
                <Controller
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <AppSelect
                      value={field.value}
                      onValueChange={field.onChange}
                      options={TASK_CATEGORY_OPTIONS}
                      className="h-9 rounded-md px-3 text-xs"
                    />
                  )}
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-foreground mb-1 block">Due Date / Time</label>
              <Controller
                control={form.control}
                name="dueAt"
                render={({ field }) => (
                  <IsoDateTimePicker
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
            </div>

            <div>
              <label className="font-semibold text-foreground mb-1 block">Instructions / Notes</label>
              <Textarea
                rows={3}
                placeholder="Specific checklist or guest requirements..."
                {...form.register("description")}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAssignModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="gap-1.5">
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Assign &amp; Notify Staff
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmModal
        isOpen={deleteTargetId !== null}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={confirmDeleteTask}
        isLoading={deletingTask}
        title="Delete Staff Task"
        description="Are you sure you want to permanently remove this assigned staff task?"
      />
    </div>
  );
}
