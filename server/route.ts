import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertTaskSchema, insertEventSchema, insertNoteSchema, insertDayOffSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Tasks
  app.get("/api/tasks/:date", async (req, res) => {
    try {
      const tasks = await storage.getTasksByDate(req.params.date);
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  app.post("/api/tasks", async (req, res) => {
    try {
      const validated = insertTaskSchema.parse(req.body);
      const task = await storage.createTask(validated);
      res.json(task);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Validation error" });
    }
  });

  app.put("/api/tasks/:id", async (req, res) => {
    try {
      const validated = insertTaskSchema.partial().parse(req.body);
      const task = await storage.updateTask(req.params.id, validated);
      res.json(task);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Update error" });
    }
  });

  app.put("/api/tasks/:id/order", async (req, res) => {
    try {
      const { order } = req.body;
      const task = await storage.updateTaskOrder(req.params.id, order);
      res.json(task);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Order update error" });
    }
  });

  app.delete("/api/tasks/:id", async (req, res) => {
    try {
      await storage.deleteTask(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(404).json({ message: error instanceof Error ? error.message : "Delete error" });
    }
  });

  // Events
  app.get("/api/events/:date", async (req, res) => {
    try {
      const events = await storage.getEventsByDate(req.params.date);
      res.json(events);
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  app.post("/api/events", async (req, res) => {
    try {
      const validated = insertEventSchema.parse(req.body);
      const event = await storage.createEvent(validated);
      res.json(event);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Validation error" });
    }
  });

  app.put("/api/events/:id", async (req, res) => {
    try {
      const validated = insertEventSchema.partial().parse(req.body);
      const event = await storage.updateEvent(req.params.id, validated);
      res.json(event);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Update error" });
    }
  });

  app.delete("/api/events/:id", async (req, res) => {
    try {
      await storage.deleteEvent(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(404).json({ message: error instanceof Error ? error.message : "Delete error" });
    }
  });

  // Notes
  app.get("/api/notes/:date", async (req, res) => {
    try {
      const note = await storage.getNoteByDate(req.params.date);
      res.json(note || null);
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  app.post("/api/notes", async (req, res) => {
    try {
      const validated = insertNoteSchema.parse(req.body);
      const note = await storage.createOrUpdateNote(validated);
      res.json(note);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Validation error" });
    }
  });

  app.delete("/api/notes/:date", async (req, res) => {
    try {
      await storage.deleteNote(req.params.date);
      res.json({ success: true });
    } catch (error) {
      res.status(404).json({ message: error instanceof Error ? error.message : "Delete error" });
    }
  });

  // Day Offs
  app.get("/api/dayoffs/:date", async (req, res) => {
    try {
      const dayOff = await storage.getDayOffByDate(req.params.date);
      res.json(dayOff || null);
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  app.post("/api/dayoffs", async (req, res) => {
    try {
      const validated = insertDayOffSchema.parse(req.body);
      const dayOff = await storage.createDayOff(validated);
      res.json(dayOff);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : "Validation error" });
    }
  });

  app.delete("/api/dayoffs/:date", async (req, res) => {
    try {
      await storage.deleteDayOff(req.params.date);
      res.json({ success: true });
    } catch (error) {
      res.status(404).json({ message: error instanceof Error ? error.message : "Delete error" });
    }
  });

  // Bulk calendar data
  app.get("/api/calendar/:startDate/:endDate", async (req, res) => {
    try {
      const data = await storage.getCalendarData(req.params.startDate, req.params.endDate);
      res.json(data);
    } catch (error) {
      res.status(500).json({ message: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
