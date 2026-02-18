import { createClient } from '@supabase/supabase-js';

// Supabase credentials
const SUPABASE_URL = 'https://olizxzcuetuhhrszzwmw.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_iqGBlM3Vko8HRfXWUCWjPQ_fZxjhsPv';

// Create Supabase client
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Types matching your application
export interface AppUser {
  id: string;
  username: string;
  role: 'admin' | 'supervisor';
  password?: string;
  fullName: string;
  designation: string;
  phone: string;
  email: string;
  address: string;
  imageUrl?: string;
}

export interface Category {
  id: string;
  name: string;
  type: 'Positive' | 'Negative' | 'Attendance';
  defaultSeverity: 'Minor' | 'Moderate' | 'Major' | 'Critical';
  isActive: boolean;
}

export interface Employee {
  id: string;
  name: string;
  shift: string;
  trainingRequired?: boolean;
}

export interface IncidentRecord {
  id: string;
  timestamp: string;
  logDate: string;
  shift: string;
  employeeId: string;
  type: 'Positive' | 'Negative' | 'Attendance';
  categoryId: string;
  description: string;
  severity: 'Minor' | 'Moderate' | 'Major' | 'Critical';
  score: number;
  supervisor: string;
  imageUrl?: string;
  notes?: string;
}

export interface Reminder {
  id: string;
  title: string;
  description: string;
  targetDate: string;
  recurrence: 'once' | 'daily' | 'weekly' | 'monthly';
  daysOfWeek?: number[];
  isCompleted: boolean;
  createdBy: string;
  createdAt: string;
}

export interface SeverityScores {
  Minor: number;
  Moderate: number;
  Major: number;
  Critical: number;
}

// Service class for Supabase operations
class SupabaseService {
  // Users operations
  async getUsers(): Promise<AppUser[]> {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('username');
      
      if (error) throw error;
      
      // Map database fields to frontend interface
      return (data || []).map(user => ({
        id: user.id,
        username: user.username,
        role: user.role,
        password: user.password,
        fullName: user.full_name,
        designation: user.designation,
        phone: user.phone,
        email: user.email,
        address: user.address,
        imageUrl: user.image_url
      }));
    } catch (error) {
      console.error('Error fetching users:', error);
      return [];
    }
  }

  async saveUsers(users: AppUser[]): Promise<boolean> {
    try {
      // Prepare users for upsert
      const usersForUpsert = users.map(user => ({
        id: user.id,
        username: user.username,
        role: user.role,
        password: user.password,
        full_name: user.fullName,
        designation: user.designation,
        phone: user.phone,
        email: user.email,
        address: user.address,
        image_url: user.imageUrl
      }));
      
      const { error } = await supabase
        .from('users')
        .upsert(usersForUpsert, { onConflict: 'id' });
      
      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error saving users:', error);
      return false;
    }
  }

  // Incidents operations
  async getIncidents(): Promise<IncidentRecord[]> {
    try {
      const { data, error } = await supabase
        .from('incidents')
        .select('*')
        .order('timestamp', { ascending: false });
      
      if (error) throw error;
      
      // Map database fields to frontend interface
      return (data || []).map(incident => ({
        id: incident.id,
        timestamp: incident.timestamp,
        logDate: incident.log_date,
        shift: incident.shift,
        employeeId: incident.employee_id,
        type: incident.type,
        categoryId: incident.category_id,
        description: incident.description,
        severity: incident.severity,
        score: incident.score,
        supervisor: incident.supervisor,
        imageUrl: incident.image_url,
        notes: incident.notes
      }));
    } catch (error) {
      console.error('Error fetching incidents:', error);
      return [];
    }
  }

  async saveIncidents(incidents: IncidentRecord[]): Promise<boolean> {
    try {
      // Prepare incidents for upsert
      const incidentsForUpsert = incidents.map(incident => ({
        id: incident.id,
        timestamp: incident.timestamp,
        log_date: incident.logDate,
        shift: incident.shift,
        employee_id: incident.employeeId,
        type: incident.type,
        category_id: incident.categoryId,
        description: incident.description,
        severity: incident.severity,
        score: incident.score,
        supervisor: incident.supervisor,
        image_url: incident.imageUrl,
        notes: incident.notes
      }));
      
      const { error } = await supabase
        .from('incidents')
        .upsert(incidentsForUpsert, { onConflict: 'id' });
      
      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error saving incidents:', error);
      return false;
    }
  }

  // Employees operations
  async getEmployees(): Promise<Employee[]> {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .order('name');
      
      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching employees:', error);
      return [];
    }
  }

  async saveEmployees(employees: Employee[]): Promise<boolean> {
    try {
      // Prepare employees for upsert
      const employeesForUpsert = employees.map(employee => ({
        id: employee.id,
        name: employee.name,
        shift: employee.shift,
        training_required: employee.trainingRequired
      }));
      
      const { error } = await supabase
        .from('employees')
        .upsert(employeesForUpsert, { onConflict: 'id' });
      
      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error saving employees:', error);
      return false;
    }
  }

  // Categories operations
  async getCategories(): Promise<Category[]> {
    try {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name');
      
      if (error) throw error;
      
      // Map database fields to frontend interface
      return (data || []).map(category => ({
        id: category.id,
        name: category.name,
        type: category.type,
        defaultSeverity: category.default_severity,
        isActive: category.is_active
      }));
    } catch (error) {
      console.error('Error fetching categories:', error);
      return [];
    }
  }

  async saveCategories(categories: Category[]): Promise<boolean> {
    try {
      // Prepare categories for upsert
      const categoriesForUpsert = categories.map(category => ({
        id: category.id,
        name: category.name,
        type: category.type,
        default_severity: category.defaultSeverity,
        is_active: category.isActive
      }));
      
      const { error } = await supabase
        .from('categories')
        .upsert(categoriesForUpsert, { onConflict: 'id' });
      
      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error saving categories:', error);
      return false;
    }
  }

  // Reminders operations
  async getReminders(): Promise<Reminder[]> {
    try {
      const { data, error } = await supabase
        .from('reminders')
        .select('*')
        .order('target_date');
      
      if (error) throw error;
      
      // Map database fields to frontend interface
      return (data || []).map(reminder => ({
        id: reminder.id,
        title: reminder.title,
        description: reminder.description,
        targetDate: reminder.target_date,
        recurrence: reminder.recurrence,
        daysOfWeek: reminder.days_of_week,
        isCompleted: reminder.is_completed,
        createdBy: reminder.created_by,
        createdAt: reminder.created_at
      }));
    } catch (error) {
      console.error('Error fetching reminders:', error);
      return [];
    }
  }

  async saveReminders(reminders: Reminder[]): Promise<boolean> {
    try {
      // Prepare reminders for upsert
      const remindersForUpsert = reminders.map(reminder => ({
        id: reminder.id,
        title: reminder.title,
        description: reminder.description,
        target_date: reminder.targetDate,
        recurrence: reminder.recurrence,
        days_of_week: reminder.daysOfWeek,
        is_completed: reminder.isCompleted,
        created_by: reminder.createdBy,
        created_at: reminder.createdAt
      }));
      
      const { error } = await supabase
        .from('reminders')
        .upsert(remindersForUpsert, { onConflict: 'id' });
      
      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error saving reminders:', error);
      return false;
    }
  }

  // Severity scores operations
  async getSeverityScores(): Promise<SeverityScores | null> {
    try {
      const { data, error } = await supabase
        .from('severity_scores')
        .select('*')
        .single();
      
      if (error) throw error;
      
      // Map database fields to frontend interface
      if (data) {
        return {
          Minor: data.minor,
          Moderate: data.moderate,  
          Major: data.major,
          Critical: data.critical
        };
      }
      return null;
    } catch (error) {
      console.error('Error fetching severity scores:', error);
      return null;
    }
  }

  async saveSeverityScores(scores: SeverityScores): Promise<boolean> {
    try {
      const scoresForUpsert = {
        id: 'scores',
        minor: scores.Minor,
        moderate: scores.Moderate,
        major: scores.Major,
        critical: scores.Critical
      };
      
      const { error } = await supabase
        .from('severity_scores')
        .upsert(scoresForUpsert, { onConflict: 'id' });
      
      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error saving severity scores:', error);
      return false;
    }
  }

  // Authentication
  async getCurrentUser(): Promise<AppUser | null> {
    try {
      const { data, error } = await supabase
        .from('current_session')
        .select('*')
        .single();
      
      if (error) throw error;
      return data?.user_data || null;
    } catch (error) {
      console.error('Error fetching current user:', error);
      return null;
    }
  }

  async saveCurrentUser(user: AppUser | null): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('current_session')
        .upsert({ id: 'current', user_data: user, updated_at: new Date().toISOString() }, { onConflict: 'id' });
      
      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error saving current user:', error);
      return false;
    }
  }
}

export const supabaseService = new SupabaseService();