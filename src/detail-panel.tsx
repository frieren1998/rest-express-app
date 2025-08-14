import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { formatDate } from "@/lib/date-utils";
import { useDragDrop } from "@/hooks/use-drag-drop";
import { cn } from "@/lib/utils";
import type { Task, Event, Note } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { TaskModal } from "./task-modal";
import { EventModal } from "./event-modal";
import {
  CalendarCheck,
  StickyNote,
  CheckSquare,
  Plus,
  Edit,
  Trash2,
  GripVertical,
  Save,
  Menu,
} from "lucide-react";

interface DetailPanelProps {
  selectedDate: string;
  isDayOff: boolean;
  onToggleDayOff: () => void;
  onToggleCalendar?: () => void;
}

export function DetailPanel({
  selectedDate,
  isDayOff,
  onToggleDayOff,
  onToggleCalendar,
}: DetailPanelProps) {
  const { t, i18n } = useTranslation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const language = i18n.language;

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | undefined>();
  const [editingEvent, setEditingEvent] = useState<Event | undefined>();
  const [noteContent, setNoteContent] = useState("");
  const [noteSaving, setNoteSaving] = useState(false);

  // Fetch data for selected date
  const { data: tasks = [], isLoading: tasksLoading } = useQuery<Task[]>({
    queryKey: ["/api/tasks", selectedDate],
  });

  const { data: events = [], isLoading: eventsLoading } = useQuery<Event[]>({
    queryKey: ["/api/events", selectedDate],
  });

  const { data: note } = useQuery<Note | null>({
    queryKey: ["/api/notes", selectedDate],
  });

  // Update note content when note data changes
  useEffect(() => {
    setNoteContent(note?.content || "");
  }, [note]);

  // Drag and drop for tasks
  const {
    draggedTask,
    handleDragStart,
    handleDragEnd,
    handleDragOver,
    handleDrop,
    isReordering,
  } = useDragDrop(tasks, selectedDate);

  // Task mutations
  const toggleTaskMutation = useMutation({
    mutationFn: async ({
      id,
      completed,
    }: {
      id: string;
      completed: boolean;
    }) => {
      const response = await apiRequest("PUT", `/api/tasks/${id}`, {
        completed,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", selectedDate] });
      queryClient.invalidateQueries({ queryKey: ["/api/calendar"] });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/tasks/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", selectedDate] });
      queryClient.invalidateQueries({ queryKey: ["/api/calendar"] });
      toast({
        title: t("common.success"),
        description: t("tasks.deleteTask"),
      });
    },
  });

  // Event mutations
  const deleteEventMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/events/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/events", selectedDate],
      });
      queryClient.invalidateQueries({ queryKey: ["/api/calendar"] });
      toast({
        title: t("common.success"),
        description: t("events.deleteEvent"),
      });
    },
  });

  // Note mutations
  const saveNoteMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest("POST", "/api/notes", {
        date: selectedDate,
        content,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notes", selectedDate] });
      toast({
        title: t("common.success"),
        description: t("notes.saved"),
      });
    },
  });

  // Auto-save notes with debounce
  useEffect(() => {
    if (noteContent === (note?.content || "")) return;

    setNoteSaving(true);
    const timeoutId = setTimeout(() => {
      if (noteContent.trim()) {
        saveNoteMutation.mutate(noteContent);
      }
      setNoteSaving(false);
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [noteContent, note?.content]);

  const handleTaskToggle = (task: Task) => {
    toggleTaskMutation.mutate({ id: task.id, completed: !task.completed });
  };

  const handleTaskEdit = (task: Task) => {
    setEditingTask(task);
    setTaskModalOpen(true);
  };

  const handleTaskDelete = (task: Task) => {
    deleteTaskMutation.mutate(task.id);
  };

  const handleEventEdit = (event: Event) => {
    setEditingEvent(event);
    setEventModalOpen(true);
  };

  const handleEventDelete = (event: Event) => {
    deleteEventMutation.mutate(event.id);
  };

  const handleAddTask = () => {
    setEditingTask(undefined);
    setTaskModalOpen(true);
  };

  const handleAddEvent = () => {
    setEditingEvent(undefined);
    setEventModalOpen(true);
  };

  const selectedDateObj = new Date(selectedDate + "T00:00:00");
  const formattedDate = formatDate(selectedDateObj, "MMMM d, yyyy", language);
  const dayName = formatDate(selectedDateObj, "EEEE", language);

  return (
    <div className="flex-1 bg-gray-50 flex flex-col overflow-hidden">
      {/* Selected Date Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h2
              className="text-xl font-semibold text-gray-900"
              data-testid="text-selected-date"
            >
              {formattedDate}
            </h2>
            <span className="text-sm text-gray-500" data-testid="text-day-name">
              {dayName}
            </span>

            {/* Day Off Toggle */}
            <div className="flex items-center space-x-2">
              <Switch
                checked={isDayOff}
                onCheckedChange={onToggleDayOff}
                data-testid="switch-day-off"
              />
              <span
                className="text-sm font-medium text-accent"
                data-testid="text-day-off-label"
              >
                {t("dayOff.label")}
              </span>
            </div>
          </div>

          {/* Mobile Calendar Toggle */}
          {onToggleCalendar && (
            <Button
              variant="ghost"
              size="sm"
              className="lg:hidden"
              onClick={onToggleCalendar}
              data-testid="button-toggle-calendar"
            >
              <Menu className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Scrollable Content Area */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
        {/* Tasks Section */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
              <CheckSquare className="h-5 w-5 text-primary" />
              <span>{t("tasks.title")}</span>
              <span
                className="text-sm font-normal text-gray-500"
                data-testid="text-tasks-count"
              >
                ({tasks.length})
              </span>
            </h3>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleAddTask}
              className="text-primary hover:bg-blue-50"
              data-testid="button-add-task"
            >
              <Plus className="h-4 w-4 mr-1" />
              {t("tasks.addTask")}
            </Button>
          </div>

          {tasksLoading ? (
            <div
              className="text-sm text-gray-500"
              data-testid="text-tasks-loading"
            >
              {t("common.loading")}
            </div>
          ) : (
            <div className="space-y-3">
              {tasks
                .sort((a, b) => a.order - b.order)
                .map((task) => (
                  <div
                    key={task.id}
                    draggable
                    onDragStart={() => handleDragStart(task)}
                    onDragEnd={handleDragEnd}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, task)}
                    className={cn(
                      "bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow cursor-move",
                      task.completed && "opacity-75",
                      draggedTask?.id === task.id && "opacity-50",
                    )}
                    data-testid={`card-task-${task.id}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3 flex-1">
                        <GripVertical className="h-4 w-4 text-gray-400" />

                        <Checkbox
                          checked={task.completed}
                          onCheckedChange={() => handleTaskToggle(task)}
                          data-testid={`checkbox-task-${task.id}`}
                        />

                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <span
                              className={cn(
                                "text-sm font-medium",
                                task.completed
                                  ? "text-gray-500 line-through"
                                  : "text-gray-900",
                              )}
                              data-testid={`text-task-title-${task.id}`}
                            >
                              {task.title}
                            </span>
                            <span
                              className={cn(
                                "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium",
                                `priority-${task.priority}`,
                              )}
                              data-testid={`badge-task-priority-${task.id}`}
                            >
                              {t(`tasks.priorities.${task.priority}`)}
                            </span>
                            <span
                              className={cn(
                                "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium",
                                `category-${task.category}`,
                              )}
                              data-testid={`badge-task-category-${task.id}`}
                            >
                              {t(`tasks.categories.${task.category}`)}
                            </span>
                          </div>
                          {task.description && (
                            <p
                              className="text-sm text-gray-500 mt-1"
                              data-testid={`text-task-description-${task.id}`}
                            >
                              {task.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleTaskEdit(task)}
                          className="p-1 text-gray-400 hover:text-gray-600"
                          data-testid={`button-edit-task-${task.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleTaskDelete(task)}
                          className="p-1 text-gray-400 hover:text-red-600"
                          data-testid={`button-delete-task-${task.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}

              {tasks.length === 0 && (
                <div
                  className="text-sm text-gray-500 text-center py-8"
                  data-testid="text-no-tasks"
                >
                  {t("tasks.addTask")}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Events Section */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
              <CalendarCheck className="h-5 w-5 text-primary" />
              <span>{t("events.title")}</span>
              <span
                className="text-sm font-normal text-gray-500"
                data-testid="text-events-count"
              >
                ({events.length})
              </span>
            </h3>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleAddEvent}
              className="text-primary hover:bg-blue-50"
              data-testid="button-add-event"
            >
              <Plus className="h-4 w-4 mr-1" />
              {t("events.addEvent")}
            </Button>
          </div>

          {eventsLoading ? (
            <div
              className="text-sm text-gray-500"
              data-testid="text-events-loading"
            >
              {t("common.loading")}
            </div>
          ) : (
            <div className="space-y-3">
              {events
                .sort((a, b) => a.startTime.localeCompare(b.startTime))
                .map((event) => (
                  <div
                    key={event.id}
                    className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow"
                    data-testid={`card-event-${event.id}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-start space-x-3 flex-1">
                        <div
                          className={cn(
                            "w-3 h-3 rounded-full mt-1.5",
                            event.category === "work" && "bg-blue-500",
                            event.category === "personal" && "bg-green-500",
                            event.category === "health" && "bg-emerald-500",
                            event.category === "social" && "bg-purple-500",
                            event.category === "other" && "bg-gray-500",
                          )}
                        />

                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <span
                              className="text-sm font-medium text-gray-900"
                              data-testid={`text-event-title-${event.id}`}
                            >
                              {event.title}
                            </span>
                            <span
                              className="text-xs text-gray-500"
                              data-testid={`text-event-time-${event.id}`}
                            >
                              {event.startTime} - {event.endTime}
                            </span>
                          </div>
                          {event.description && (
                            <p
                              className="text-sm text-gray-500 mt-1"
                              data-testid={`text-event-description-${event.id}`}
                            >
                              {event.description}
                            </p>
                          )}
                          <div className="flex items-center space-x-2 mt-2">
                            <span
                              className={cn(
                                "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium",
                                `category-${event.category}`,
                              )}
                              data-testid={`badge-event-category-${event.id}`}
                            >
                              {t(`events.categories.${event.category}`)}
                            </span>
                            {event.location && (
                              <span
                                className="text-xs text-gray-400"
                                data-testid={`text-event-location-${event.id}`}
                              >
                                {event.location}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEventEdit(event)}
                          className="p-1 text-gray-400 hover:text-gray-600"
                          data-testid={`button-edit-event-${event.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEventDelete(event)}
                          className="p-1 text-gray-400 hover:text-red-600"
                          data-testid={`button-delete-event-${event.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}

              {events.length === 0 && (
                <div
                  className="text-sm text-gray-500 text-center py-8"
                  data-testid="text-no-events"
                >
                  {t("events.addEvent")}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Notes Section */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center space-x-2">
              <StickyNote className="h-5 w-5 text-primary" />
              <span>{t("notes.title")}</span>
            </h3>

            <div className="flex items-center space-x-2 text-xs text-gray-500">
              {noteSaving && (
                <span data-testid="text-notes-saving">{t("notes.saving")}</span>
              )}
              {!noteSaving && note && (
                <span data-testid="text-notes-saved">{t("notes.saved")}</span>
              )}
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200">
            <Textarea
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              className="w-full h-32 border-0 rounded-lg resize-none focus:ring-2 focus:ring-primary focus:border-transparent"
              placeholder={t("notes.placeholder")}
              data-testid="textarea-notes"
            />
          </div>
        </section>
      </div>

      {/* Modals */}
      <TaskModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        selectedDate={selectedDate}
        task={editingTask}
      />

      <EventModal
        isOpen={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        selectedDate={selectedDate}
        event={editingEvent}
      />
    </div>
  );
}
